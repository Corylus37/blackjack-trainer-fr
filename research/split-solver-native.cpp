// Clean-room native prototype for the composition-dependent split solver.
// This file is research-only; production integration is deliberately separate.
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <iostream>
#include <limits>
#include <string>
#include <stdexcept>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include <sys/resource.h>

using Counts = std::array<int, 10>;

// At most 78 player cards can be drawn after the original pair and dealer
// upcard: at most four split hands, each with at most 20 cards when split Aces
// may be played normally. The maximum is pair Ace + replacement Ace: draw
// eight more Aces to soft 20, a 2 to become hard 12, then nine Aces to reach 21.
// The two original pair cards are already absent from the initial shoe, so
// at most 4 * 20 - 2 = 78 are depleted. The one-card split-Ace rule is stricter.
constexpr auto makeBinomialTable() {
    std::array<std::array<std::uint64_t,11>,88> table{};
    for(int n=0;n<88;n++) {
        table[n][0]=1;
        for(int k=1;k<=10&&k<=n;k++)
            table[n][k]=(k==n)?1:table[n-1][k-1]+table[n-1][k];
    }
    return table;
}
constexpr auto BINOMIAL=makeBinomialTable();
constexpr int MAX_PLAYER_DEPLETION=78;

static std::uint64_t rankDepletion(const Counts& drawn) {
    int prefix=0;
    std::uint64_t rank=0;
    for(int i=0;i<10;i++) {
        if(drawn[i]<0)throw std::logic_error("negative player depletion count");
        prefix+=drawn[i];
        if(prefix>MAX_PLAYER_DEPLETION)throw std::logic_error("player depletion exceeded proven 78-card bound");
        const int separator=prefix+i;
        rank+=BINOMIAL[separator][i+1];
    }
    return rank;
}

static int handTotal(int raw,int aces);

static int maxFutureDraws(int raw,int aces,int memo[32][32]) {
    if(handTotal(raw,aces)>=21)return 0;
    int& cached=memo[raw][aces];
    if(cached>=0)return cached;
    int best=0;
    for(int card=1;card<=10;card++) {
        const int nextRaw=raw+card;
        const int nextAces=aces+(card==1);
        const int draws=1+(handTotal(nextRaw,nextAces)<21?maxFutureDraws(nextRaw,nextAces,memo):0);
        best=std::max(best,draws);
    }
    cached=best;
    return best;
}

static bool selfTestHandCardBound() {
    int maximumCards=0;
    for(int pair=1;pair<=10;pair++)for(int replacement=1;replacement<=10;replacement++) {
        int memo[32][32];
        for(int i=0;i<32;i++)for(int j=0;j<32;j++)memo[i][j]=-1;
        const int raw=pair+replacement;
        const int aces=(pair==1?1:0)+(replacement==1?1:0);
        maximumCards=std::max(maximumCards,2+maxFutureDraws(raw,aces,memo));
    }
    return maximumCards==20;
}

static bool selfTestDepletionRank() {
    Counts drawn{};
    std::unordered_set<std::uint64_t> ranks;
    std::size_t visited=0;
    std::function<bool(int,int)> enumerate=[&](int index,int remaining) {
        if(index==10) {
            if(!ranks.insert(rankDepletion(drawn)).second)return false;
            ++visited;
            return true;
        }
        for(int n=0;n<=remaining;n++) {
            drawn[index]=n;
            if(!enumerate(index+1,remaining-n))return false;
        }
        return true;
    };
    if(!enumerate(0,4)||visited!=1001)return false;
    drawn.fill(0);drawn[0]=78;
    const auto boundary=rankDepletion(drawn);
    if(boundary>=BINOMIAL[87][10]+BINOMIAL[87][9])return false;
    drawn[0]=79;
    try { (void)rankDepletion(drawn); return false; }
    catch(const std::logic_error&) {}
    return true;
}

struct Rules {
    int maxHands = 4;
    bool das = true;
    bool splitAcesOneCard = true;
    bool resplitAces = false;
    bool h17 = false;
    bool doubleAnyTwo = true;
    int doubleMin = 2;
    int doubleMax = 11;
};

struct Hand {
    int raw = 0;
    int aces = 0;
    int count = 0;
    int bet = 1;
    bool done = false;
    bool locked = false;
    int pair = 0;
};

struct CardCountGuard {
    int& count;
    explicit CardCountGuard(int& value) : count(value) { --count; }
    ~CardCountGuard() { ++count; }
};
struct HandGuard {
    Hand& hand;
    Hand original;
    explicit HandGuard(Hand& value) : hand(value), original(value) {}
    ~HandGuard() { hand=original; }
};
struct SplitHandsGuard {
    std::vector<Hand>& hands;
    std::size_t index;
    Hand original;
    SplitHandsGuard(std::vector<Hand>& value,std::size_t at,const Hand& oldHand,const Hand& first,const Hand& second)
        : hands(value),index(at),original(oldHand) {
        hands.erase(hands.begin()+index);
        hands.insert(hands.begin()+index,second);
        hands.insert(hands.begin()+index,first);
    }
    ~SplitHandsGuard() {
        hands.erase(hands.begin()+index,hands.begin()+index+2);
        hands.insert(hands.begin()+index,original);
    }
};

struct Result {
    double ev = 0.0;
    double insurance = 0.0;
};

struct PlayerStateBudgetExceeded : std::runtime_error {
    PlayerStateBudgetExceeded() : std::runtime_error("player state budget exceeded") {}
};

static bool selfTestScopedRollback() {
    int count=2;
    try {
        CardCountGuard first(count);
        CardCountGuard second(count);
        if(count!=0)return false;
        throw std::runtime_error("rollback test");
    } catch(const std::runtime_error&) {}
    if(count!=2)return false;

    Hand hand;
    hand.raw=10;
    try {
        HandGuard guard(hand);
        hand.raw=21;
        hand.done=true;
        throw std::runtime_error("hand rollback test");
    } catch(const std::runtime_error&) {}
    if(hand.raw!=10||hand.done)return false;

    std::vector<Hand> hands(1);
    hands[0].raw=8;
    const Hand original=hands[0];
    Hand firstHand;firstHand.raw=9;
    Hand secondHand;secondHand.raw=10;
    try {
        SplitHandsGuard guard(hands,0,original,firstHand,secondHand);
        if(hands.size()!=2||hands[0].raw!=9||hands[1].raw!=10)return false;
        throw std::runtime_error("split rollback test");
    } catch(const std::runtime_error&) {}
    return hands.size()==1&&hands[0].raw==8;
}

static int cardRaw(int rank) { return rank == 9 ? 10 : rank + 1; }
static int cardAce(int rank) { return rank == 0 ? 1 : 0; }
static int handTotal(int raw, int aces) { return aces > 0 && raw + 10 <= 21 ? raw + 10 : raw; }
static bool handSoft(int raw, int aces) { return aces > 0 && raw + 10 <= 21; }
static int cardsLeft(const Counts& cs) { int n=0; for(int x:cs)n+=x; return n; }

struct DealerEdge { int rank; int target; int outcome; };
struct DealerNode {
    std::array<std::uint8_t,10> drawn{};
    int raw=0, aces=0, depth=0;
    std::vector<DealerEdge> edges;
};

struct CountsHash {
    std::size_t operator()(const Counts& cs) const noexcept {
        std::uint64_t h=0x9e3779b97f4a7c15ull;
        for(int x:cs){h^=static_cast<std::uint64_t>(x)+0x9e3779b97f4a7c15ull+(h<<6)+(h>>2);}
        h^=h>>30;h*=0xbf58476d1ce4e5b9ull;h^=h>>27;h*=0x94d049bb133111ebull;h^=h>>31;
        return static_cast<std::size_t>(h);
    }
};

struct CompactPlayerKey {
    std::array<std::uint8_t,11> packed{};
    bool operator==(const CompactPlayerKey& o) const noexcept {
        return std::memcmp(this,&o,sizeof(CompactPlayerKey))==0;
    }
};

class PlayerMemo {
public:
    explicit PlayerMemo(std::size_t maxStates,bool trackInsurance) : trackInsurance_(trackInsurance) {
        std::size_t capacity=1;
        // Keep the open-addressed table below 50% occupancy at the live-state cap.
        // This deliberate slot/tag memory overhead keeps probe chains short at the live-state cap.
        while(capacity<2||capacity<maxStates*2)capacity<<=1;
        slots_.assign(capacity,0);
        epochs_.assign(capacity,0);
        mask_=capacity-1;
        keys_.reserve(maxStates);
        values_.reserve(maxStates);
        if(trackInsurance_)insurance_.reserve(maxStates);
        if(maxStates>=std::numeric_limits<std::uint32_t>::max())throw std::logic_error("memo index exceeds 32-bit slot encoding");
    }
    std::size_t size() const noexcept { return keys_.size(); }
    std::size_t allocatedBytes() const noexcept {
        return slots_.capacity()*sizeof(slots_[0])
             + epochs_.capacity()*sizeof(epochs_[0])
             + keys_.capacity()*sizeof(keys_[0])
             + values_.capacity()*sizeof(values_[0])
             + insurance_.capacity()*sizeof(insurance_[0]);
    }
    void clear() {
        // A generation tag makes the whole table logically empty in O(1).
        // On the 8-bit generation wrap, clear only the tag array before reuse.
        ++epoch_;
        if(epoch_==0){std::fill(epochs_.begin(),epochs_.end(),0);epoch_=1;}
        keys_.clear();values_.clear();insurance_.clear();
    }
    bool find(const CompactPlayerKey& key,Result& value) const {
        const std::uint64_t hash=hashKey(key);
        std::size_t slot=static_cast<std::size_t>(hash)&mask_;
        const std::size_t step=(static_cast<std::size_t>(hash>>32)|1u)&mask_;
        while(epochs_[slot]==epoch_){
            const std::size_t index=slots_[slot]-1;
            if(keys_[index]==key){value.ev=values_[index];value.insurance=trackInsurance_?insurance_[index]:0.0;return true;}
            slot=(slot+step)&mask_;
        }
        return false;
    }
    void insert(const CompactPlayerKey& key,const Result& value) {
        const std::uint64_t hash=hashKey(key);
        std::size_t slot=static_cast<std::size_t>(hash)&mask_;
        const std::size_t step=(static_cast<std::size_t>(hash>>32)|1u)&mask_;
        while(epochs_[slot]==epoch_){
            const std::size_t index=slots_[slot]-1;
            if(keys_[index]==key){values_[index]=value.ev;if(trackInsurance_)insurance_[index]=value.insurance;return;}
            slot=(slot+step)&mask_;
        }
        keys_.push_back(key);values_.push_back(value.ev);if(trackInsurance_)insurance_.push_back(value.insurance);
        slots_[slot]=static_cast<std::uint32_t>(keys_.size());
        epochs_[slot]=epoch_;
    }
private:
    std::vector<std::uint32_t> slots_;
    std::vector<std::uint8_t> epochs_;
    std::uint8_t epoch_=1;
    std::vector<CompactPlayerKey> keys_;
    std::vector<double> values_;
    std::vector<double> insurance_;
    bool trackInsurance_=false;
    std::size_t mask_=0;
    static std::uint64_t hashKey(const CompactPlayerKey& key) noexcept {
        static_assert(sizeof(CompactPlayerKey)==11,"CompactPlayerKey must remain an 11-byte value");
        std::uint64_t h=1469598103934665603ull;
        for(std::uint8_t byte:key.packed){h^=byte;h*=1099511628211ull;}
        h^=h>>33;h*=0xff51afd7ed558ccdull;h^=h>>33;
        h*=0xc4ceb9fe1a85ec53ull;h^=h>>33;
        return h?h:1ull;
    }
};

static bool selfTestMemoClear() {
    PlayerMemo memo(32,false);
    Result value{};
    for(int cycle=0;cycle<300;cycle++) {
        std::array<CompactPlayerKey,16> keys{};
        for(int item=0;item<static_cast<int>(keys.size());item++) {
            keys[item].packed[0]=static_cast<std::uint8_t>(cycle+1);
            keys[item].packed[1]=static_cast<std::uint8_t>(item);
            memo.insert(keys[item],{static_cast<double>(cycle*16+item),0.0});
            if(memo.size()!=static_cast<std::size_t>(item+1))return false;
        }
        if(memo.size()!=keys.size())return false;
        for(int item=0;item<static_cast<int>(keys.size());item++)
            if(!memo.find(keys[item],value)||value.ev!=cycle*16+item)return false;
        memo.clear();
        if(memo.size()!=0)return false;
        for(const auto& key:keys)if(memo.find(key,value))return false;
    }
    return true;
}

class SplitSolver {
public:
    SplitSolver(int pairValue, int upcard, Counts remaining, Rules rules, std::size_t stateLimitOverride=0,
                int firstRankOnly=-1,int secondRankMin=-1,int secondRankMax=-1)
        : pairValue_(pairValue), upcard_(upcard), cs_(remaining), initialCounts_(remaining), rules_(rules),
          firstRankOnly_(firstRankOnly), secondRankMin_(secondRankMin), secondRankMax_(secondRankMax),
          stateLimit_(stateLimitOverride?stateLimitOverride:(cardsLeft(remaining)<30?8000000:(rules.maxHands<=2?2000000:(rules.maxHands==3?16000000:64000000)))),
          dealerRaw_(upcard), dealerAces_(upcard==1?1:0), memo_(stateLimit_,upcard==1||upcard==10) {
        buildDealerGraph();
        dealerMemoCompact_.reserve(1u<<16);
        dealerMemoFull_.reserve(1u<<10);
        dealerProbScratch_.resize(dealerNodes_.size());
    }

    Result solve() {
        solveStarted_=std::chrono::steady_clock::now();
        lastProgressReport_=0;
        const int left=cardsLeft(cs_);
        if(left<2) return {std::numeric_limits<double>::quiet_NaN(),0};
        Result total{};
        std::size_t peakPlayerStates=0,discardedPlayerStates=0;
        peakMemoStates_=0; peakMemoAllocatedBytes_=memo_.allocatedBytes(); playerStates_=0; totalPlayerStates_=0; discardedPlayerStates_=0; partitionRetries_=0; rootProbabilityMass_=0.0;
        for(int first=0;first<10;first++) if(cs_[first]>0&&(firstRankOnly_<0||first==firstRankOnly_)) {
            const Result totalBefore=total;
            const std::size_t exploredBefore=totalPlayerStates_;
            const double pFirst=static_cast<double>(cs_[first])/left;
            CardCountGuard firstCard(cs_[first]);
            const int leftAfterFirst=left-1;
            double selectedSecondMass=0.0;
            for(int second=0;second<10;second++) if(cs_[second]>0&&(secondRankMin_<0||(second>=secondRankMin_&&second<=secondRankMax_)))
                selectedSecondMass+=static_cast<double>(cs_[second])/leftAfterFirst;
            rootProbabilityMass_+=pFirst*selectedSecondMass;
            auto evaluateSecond=[&](int second,double probability,bool isolateOutcomes=false) {
                CardCountGuard secondCard(cs_[second]);
                const bool aceSplit=pairValue_==1;
                const int firstRaw=pairValue_+cardRaw(first), secondRaw=pairValue_+cardRaw(second);
                const int firstAces=(aceSplit?1:0)+cardAce(first), secondAces=(aceSplit?1:0)+cardAce(second);
                const int firstTotal=handTotal(firstRaw,firstAces), secondTotal=handTotal(secondRaw,secondAces);
                const bool firstPair=cardRaw(first)==pairValue_, secondPair=cardRaw(second)==pairValue_;
                const bool lock=aceSplit&&rules_.splitAcesOneCard;
                const bool firstCanResplit=lock&&firstPair&&rules_.resplitAces&&rules_.maxHands>2&&cardsLeft(cs_)>=2;
                const bool secondCanResplit=lock&&secondPair&&rules_.resplitAces&&rules_.maxHands>2&&cardsLeft(cs_)>=2;
                std::vector<Hand> hands(2);
                hands.reserve(rules_.maxHands);
                hands[0]={firstRaw,firstAces,2,1,lock?!firstCanResplit:firstTotal>=21,lock,firstPair?pairValue_:0};
                hands[1]={secondRaw,secondAces,2,1,lock?!secondCanResplit:secondTotal>=21,lock,secondPair?pairValue_:0};
                Result value;
                try { value=solveHands(hands,0,isolateOutcomes); }
                catch(const PlayerStateBudgetExceeded&) {
                    if(isolateOutcomes)throw;
                    ++partitionRetries_;
                    clearMemo();
                    value=solveHands(hands,0,true);
                }
                total.ev+=probability*value.ev;
                total.insurance+=probability*value.insurance;
            };
            clearMemo();
            try {
                for(int second=0;second<10;second++) if(cs_[second]>0&&(secondRankMin_<0||(second>=secondRankMin_&&second<=secondRankMax_))) {
                    const double probability=pFirst*static_cast<double>(cs_[second])/leftAfterFirst;
                    evaluateSecond(second,probability);
                }
                peakPlayerStates=std::max(peakPlayerStates,peakMemoStates_);
                std::cerr<<"first replacement rank "<<first<<": "<<(totalPlayerStates_-exploredBefore)<<" explored states\n";
            } catch(const PlayerStateBudgetExceeded&) {
                discardedPlayerStates+=totalPlayerStates_-exploredBefore;
                peakPlayerStates=std::max(peakPlayerStates,peakMemoStates_);
                std::cerr<<"first replacement rank "<<first<<" exceeded shared memo cap; retrying grouped second-card partitions\\n";
                bool completed=false;
                for(const int groupSize:{4,2,1}) {
                    total=totalBefore;
                    const std::size_t groupAttemptStart=totalPlayerStates_;
                    int groupIndex=0;
                    try {
                        for(int second=0;second<10;second++) if(cs_[second]>0&&(secondRankMin_<0||(second>=secondRankMin_&&second<=secondRankMax_))) {
                            if(groupIndex%groupSize==0)clearMemo();
                            const double probability=pFirst*static_cast<double>(cs_[second])/leftAfterFirst;
                            evaluateSecond(second,probability,true);
                            ++groupIndex;
                        }
                        peakPlayerStates=std::max(peakPlayerStates,peakMemoStates_);
                        std::cerr<<"first replacement rank "<<first<<" completed with second-card groups of "<<groupSize
                                 <<"; "<<(totalPlayerStates_-groupAttemptStart)<<" explored states\\n";
                        completed=true;
                        break;
                    } catch(const PlayerStateBudgetExceeded&) {
                        ++partitionRetries_;
                        discardedPlayerStates+=totalPlayerStates_-groupAttemptStart;
                        peakPlayerStates=std::max(peakPlayerStates,peakMemoStates_);
                        std::cerr<<"first replacement rank "<<first<<" retrying second-card groups of "<<(groupSize==4?2:1)<<"\\n";
                    }
                }
                if(!completed)throw PlayerStateBudgetExceeded();
            }
        }
        playerStates_=totalPlayerStates_;
        peakPlayerStates_=peakPlayerStates;
        discardedPlayerStates_=discardedPlayerStates;
        return total;
    }

    void clearMemo() {
        memo_.clear();
        playerStates_=0;
    }
    std::size_t totalPlayerStates() const { return totalPlayerStates_; }
    std::size_t playerStates() const { return playerStates_; }
    std::size_t peakPlayerStates() const { return peakPlayerStates_; }
    std::size_t peakMemoAllocatedBytes() const { return peakMemoAllocatedBytes_; }
    std::size_t discardedPlayerStates() const { return discardedPlayerStates_; }
    std::size_t partitionRetries() const { return partitionRetries_; }
    double rootProbabilityMass() const { return rootProbabilityMass_; }
    void setStateLimitForTesting(std::size_t limit) { stateLimit_=limit; partitionRetries_=0; }
    std::size_t dealerCompositions() const { return dealerMemoCompact_.size()+dealerMemoFull_.size(); }
    std::size_t dealerNodes() const { return dealerNodes_.size(); }
    int dealerMaxDraws() const { return dealerMaxDraws_; }

private:
    int pairValue_, upcard_;
    Counts cs_;
    Counts initialCounts_;
    Rules rules_;
    // Optional root-card filters support exact decomposition and independent branch tests.
    int firstRankOnly_=-1,secondRankMin_=-1,secondRankMax_=-1;
    std::size_t stateLimit_;
    int dealerRaw_, dealerAces_;
    std::vector<DealerNode> dealerNodes_;
    int dealerMaxDraws_=0;
    std::unordered_map<std::uint64_t,std::array<double,7>> dealerMemoCompact_;
    std::unordered_map<std::uint64_t,std::array<double,24>> dealerMemoFull_;
    PlayerMemo memo_;
    std::vector<double> dealerProbScratch_;
    std::size_t playerStates_=0;
    std::size_t totalPlayerStates_=0;
    std::size_t peakMemoStates_=0;
    std::size_t peakMemoAllocatedBytes_=0;
    std::size_t peakPlayerStates_=0;
    std::size_t discardedPlayerStates_=0;
    std::size_t partitionRetries_=0;
    double rootProbabilityMass_=0.0;
    std::chrono::steady_clock::time_point solveStarted_{};
    std::size_t lastProgressReport_=0;
    static constexpr std::size_t maxStates_=256000000;

    static std::string countsKey(const std::array<std::uint8_t,10>& c) {
        return std::string(reinterpret_cast<const char*>(c.data()),c.size());
    }

    void buildDealerGraph() {
        DealerNode root;
        root.raw=dealerRaw_;root.aces=dealerAces_;
        dealerNodes_.push_back(root);
        std::unordered_map<std::string,int> indices;
        indices.emplace(countsKey(root.drawn),0);
        for(std::size_t n=0;n<dealerNodes_.size();n++) {
            const auto drawn=dealerNodes_[n].drawn;
            const int raw=dealerNodes_[n].raw, aces=dealerNodes_[n].aces, depth=dealerNodes_[n].depth;
            std::vector<DealerEdge> edges;
            edges.reserve(10);
            for(int rank=0;rank<10;rank++) {
                auto child=drawn;child[rank]++;
                const int childRaw=raw+cardRaw(rank), childAces=aces+cardAce(rank);
                const int value=handTotal(childRaw,childAces);
                const bool soft=handSoft(childRaw,childAces);
                const int draws=depth+1;
                const bool natural=draws==1&&value==21;
                const bool mustHit=value<17||(value==17&&soft&&rules_.h17);
                if(value>21||natural||!mustHit) {
                    const int outcome=value>21?1:natural?0:value+2;
                    edges.push_back({rank,-1,outcome});
                    dealerMaxDraws_=std::max(dealerMaxDraws_,draws);
                } else {
                    const std::string key=countsKey(child);
                    auto it=indices.find(key);
                    int target;
                    if(it==indices.end()) {
                        target=static_cast<int>(dealerNodes_.size());
                        indices.emplace(key,target);
                        DealerNode next;next.drawn=child;next.raw=childRaw;next.aces=childAces;next.depth=draws;
                        dealerNodes_.push_back(std::move(next));
                    } else target=it->second;
                    edges.push_back({rank,target,-1});
                }
            }
            dealerNodes_[n].edges=std::move(edges);
        }
    }

    static std::uint64_t packCounts(const Counts& cs) {
        std::uint64_t key=0;
        for(int i=0;i<9;i++)key|=static_cast<std::uint64_t>(cs[i])<<(6*i);
        key|=static_cast<std::uint64_t>(cs[9])<<54;
        return key;
    }

    std::array<double,24> dealerDistributionFull(const Counts& cs) {
        const std::uint64_t key=packCounts(cs);
        auto found=dealerMemoFull_.find(key);
        if(found!=dealerMemoFull_.end())return found->second;
        const int left=cardsLeft(cs);
        std::fill(dealerProbScratch_.begin(),dealerProbScratch_.end(),0.0);
        std::array<double,24> distribution{};
        dealerProbScratch_[0]=1.0;
        for(std::size_t n=0;n<dealerNodes_.size();n++) {
            const double stateProbability=dealerProbScratch_[n];
            if(stateProbability==0)continue;
            const auto& node=dealerNodes_[n];
            const int remaining=left-node.depth;
            if(remaining==0){const int finalTotal=handTotal(node.raw,node.aces);distribution[std::clamp(finalTotal,0,21)+2]+=stateProbability;continue;}
            if(remaining<0)continue;
            for(const auto& edge:node.edges) {
                const int available=cs[edge.rank]-node.drawn[edge.rank];
                if(available<=0)continue;
                const double p=stateProbability*static_cast<double>(available)/remaining;
                if(edge.target>=0)dealerProbScratch_[edge.target]+=p;
                else distribution[edge.outcome]+=p;
            }
        }
        dealerMemoFull_.emplace(key,distribution);
        return distribution;
    }

    // With at least dealerMaxDraws_ cards remaining, the dealer cannot run
    // out before standing. Only natural, bust, and totals 17..21 are possible.
    // Store these seven outcomes instead of 24 doubles for the overwhelmingly
    // common full-shoe compositions.
    std::array<double,7> dealerDistributionCompact(const Counts& cs) {
        const std::uint64_t key=packCounts(cs);
        auto found=dealerMemoCompact_.find(key);
        if(found!=dealerMemoCompact_.end())return found->second;
        const int left=cardsLeft(cs);
        if(left<dealerMaxDraws_)throw std::logic_error("compact dealer distribution used with an insufficient shoe");
        std::fill(dealerProbScratch_.begin(),dealerProbScratch_.end(),0.0);
        std::array<double,7> distribution{};
        dealerProbScratch_[0]=1.0;
        for(std::size_t n=0;n<dealerNodes_.size();n++) {
            const double stateProbability=dealerProbScratch_[n];
            if(stateProbability==0)continue;
            const auto& node=dealerNodes_[n];
            const int remaining=left-node.depth;
            if(remaining<=0)throw std::logic_error("dealer graph exceeded its proven draw bound");
            for(const auto& edge:node.edges) {
                const int available=cs[edge.rank]-node.drawn[edge.rank];
                if(available<=0)continue;
                const double p=stateProbability*static_cast<double>(available)/remaining;
                if(edge.target>=0)dealerProbScratch_[edge.target]+=p;
                else if(edge.outcome==0)distribution[0]+=p;
                else if(edge.outcome==1)distribution[1]+=p;
                else if(edge.outcome>=19&&edge.outcome<=23)distribution[edge.outcome-17]+=p;
                else throw std::logic_error("unexpected nonterminal dealer outcome in compact distribution");
            }
        }
        dealerMemoCompact_.emplace(key,distribution);
        return distribution;
    }

    double payout(const std::vector<Hand>& hands,int dealerTotal,bool bust,bool natural) const {
        double value=0;
        for(const auto& h:hands) {
            const int player=handTotal(h.raw,h.aces);
            if(player>21||natural)value-=h.bet;
            else if(bust)value+=h.bet;
            else if(player>dealerTotal)value+=h.bet;
            else if(player<dealerTotal)value-=h.bet;
        }
        return value;
    }

    Result dealerEV(const std::vector<Hand>& hands,const Counts& cs) {
        bool allBust=true;
        int wager=0;
        for(const auto& h:hands){wager+=h.bet;if(handTotal(h.raw,h.aces)<=21)allBust=false;}
        const int left=cardsLeft(cs);
        if(allBust) {
            double natural=0;
            if(upcard_==1&&left>0)natural=static_cast<double>(cs[9])/left;
            else if(upcard_==10&&left>0)natural=static_cast<double>(cs[0])/left;
            return {-static_cast<double>(wager),natural};
        }
        if(left>=dealerMaxDraws_) {
            const auto dist=dealerDistributionCompact(cs);
            double ev=dist[0]*payout(hands,21,false,true)+dist[1]*payout(hands,22,true,false);
            for(int dealer=17;dealer<=21;dealer++)ev+=dist[dealer-15]*payout(hands,dealer,false,false);
            return {ev,dist[0]};
        }
        const auto dist=dealerDistributionFull(cs);
        double ev=0;
        for(int o=0;o<24;o++)if(dist[o]) {
            const bool natural=o==0,bust=o==1;
            const int dealer=natural?21:bust?22:o-2;
            ev+=dist[o]*payout(hands,dealer,bust,natural);
        }
        return {ev,dist[0]};
    }

    bool doubleAllowed(const Hand& h) const {
        if(!rules_.das||h.count!=2||h.bet!=1)return false;
        const int value=handTotal(h.raw,h.aces);
        if(rules_.doubleAnyTwo)return true;
        if(handSoft(h.raw,h.aces))return false;
        return value>=rules_.doubleMin&&value<=rules_.doubleMax;
    }

    double handUpperBound(const Hand& h) const {
        const int value=handTotal(h.raw,h.aces);
        if(value>21)return -h.bet;
        if(h.done||value>=21||h.locked)return h.bet;
        return h.bet*(doubleAllowed(h)?2:1);
    }

    double splitActionUpperBound(const std::vector<Hand>& hands,int index,int left) const {
        const Hand& original=hands[index];
        double other=0;
        for(int i=0;i<static_cast<int>(hands.size());i++)if(i!=index)other+=handUpperBound(hands[i]);
        const int freeSlots=rules_.maxHands-static_cast<int>(hands.size())-1;
        if(freeSlots>0)other+=freeSlots*(rules_.das?2:1);
        const bool aceSplit=original.pair==1;
        double upper=0;
        for(int first=0;first<10;first++)if(cs_[first]>0) {
            const double pFirst=static_cast<double>(cs_[first])/left;
            for(int second=0;second<10;second++) {
                const int availableSecond=cs_[second]-(first==second?1:0);
                if(availableSecond<=0)continue;
                const double probability=pFirst*static_cast<double>(availableSecond)/(left-1);
                const int firstRaw=original.pair+cardRaw(first),secondRaw=original.pair+cardRaw(second);
                const int firstAces=(aceSplit?1:0)+cardAce(first),secondAces=(aceSplit?1:0)+cardAce(second);
                Hand firstHand{firstRaw,firstAces,2,original.bet,handTotal(firstRaw,firstAces)>=21,aceSplit&&rules_.splitAcesOneCard,0};
                Hand secondHand{secondRaw,secondAces,2,original.bet,handTotal(secondRaw,secondAces)>=21,aceSplit&&rules_.splitAcesOneCard,0};
                upper+=probability*(other+handUpperBound(firstHand)+handUpperBound(secondHand));
            }
        }
        return upper;
    }

    double otherHandsUpperBound(const std::vector<Hand>& hands,int currentIndex) const {
        double bound=0;
        for(int i=0;i<static_cast<int>(hands.size());i++)if(i!=currentIndex)bound+=handUpperBound(hands[i]);
        const int freeSlots=rules_.maxHands-static_cast<int>(hands.size());
        if(freeSlots>0)bound+=freeSlots*(rules_.das?2:1);
        return bound;
    }

    CompactPlayerKey makeKey(const std::vector<Hand>& hands,int index,const Counts& cs) const {
        CompactPlayerKey key{};
        Counts drawn{};
        for(int i=0;i<10;i++)drawn[i]=initialCounts_[i]-cs[i];
        const std::uint64_t drawnPacked=rankDepletion(drawn);
        std::uint64_t statePacked=0;

        // Four 9-bit hand descriptors occupy bits 0..35. Bits 36..37 hold
        // the active index; hand count is inferred from nonzero descriptors.
        // Completed hands need only total and wager; pending hands preserve
        // every decision-relevant flag; a locked split Ace is inferred from the
        // pair marker plus the global one-card-after-split rule.
        auto encodeCompleted=[](const Hand& h) {
            const int total=std::min(handTotal(h.raw,h.aces),22);
            return static_cast<std::uint16_t>(total|(h.bet>1?1u<<8:0));
        };
        auto encodePending=[&](const Hand& h) {
            const int total=std::min(handTotal(h.raw,h.aces),22);
            if(h.bet!=1)throw std::logic_error("a doubled hand must be in the completed prefix");
            const bool canResplit=static_cast<int>(hands.size())<rules_.maxHands&&cardsLeft(cs)>=2;
            const bool pairEligible=h.pair!=0&&canResplit&&(h.pair!=1||rules_.resplitAces);
            std::uint16_t encoded=static_cast<std::uint16_t>(total);
            const bool terminal=h.done||total>=21||(h.locked&&!pairEligible);
            const bool inferredLocked=pairEligible&&h.pair==1&&rules_.splitAcesOneCard;
            if(terminal)encoded|=1u<<6;
            if(pairEligible)encoded|=1u<<7;
            const bool countTwo=pairEligible||(!terminal&&!h.locked&&doubleAllowed(h));
            if(countTwo)encoded|=1u<<8;
            if(!terminal&&!inferredLocked&&handSoft(h.raw,h.aces))encoded|=1u<<5;
            return encoded;
        };

        std::array<std::uint16_t,4> descriptors{};
        for(int i=0;i<index;i++)descriptors[i]=encodeCompleted(hands[i]);
        for(int i=0;i<index;i++)for(int j=i+1;j<index;j++)
            if(descriptors[j]<descriptors[i])std::swap(descriptors[i],descriptors[j]);
        for(int i=index;i<static_cast<int>(hands.size());i++)descriptors[i]=encodePending(hands[i]);
        // Future-hand order is deliberately retained. Only completed hands
        // are exchangeable after their decisions have ended.
        for(int i=0;i<static_cast<int>(hands.size());i++)
            statePacked|=static_cast<std::uint64_t>(descriptors[i])<<(9*i);
        statePacked|=static_cast<std::uint64_t>(index)<<36;
        for(int i=0;i<static_cast<int>(hands.size());i++)if(descriptors[i]==0)throw std::logic_error("zero hand descriptor would make hand count ambiguous");
        // The 43-bit depletion rank and 38-bit hand state fill 81 bits.
        for(int i=0;i<5;i++)key.packed[i]=static_cast<std::uint8_t>(drawnPacked>>(8*i));
        key.packed[5]=static_cast<std::uint8_t>(((drawnPacked>>40)&0x07)|((statePacked&0x1f)<<3));
        const std::uint64_t stateTail=statePacked>>5;
        for(int i=0;i<5;i++)key.packed[6+i]=static_cast<std::uint8_t>(stateTail>>(8*i));
        return key;
    }

    Result solveHands(std::vector<Hand>& hands,int index,bool isolateOutcomes=false) {
        const int left=cardsLeft(cs_);
        while(index<static_cast<int>(hands.size())) {
            const Hand& h=hands[index];
            const int value=handTotal(h.raw,h.aces);
            const bool canResplit=static_cast<int>(hands.size())<rules_.maxHands&&left>=2;
            const bool lockedCannotResplit=h.locked&&(h.pair!=1||!rules_.resplitAces||!canResplit);
            if(h.done||value>=21||lockedCannotResplit){index++;continue;}
            break;
        }
        if(index>=static_cast<int>(hands.size()))return dealerEV(hands,cs_);

        const CompactPlayerKey key=makeKey(hands,index,cs_);
        Result memoValue;
        if(memo_.find(key,memoValue))return memoValue;
        if(memo_.size()>=stateLimit_)throw PlayerStateBudgetExceeded();
        ++playerStates_;
        ++totalPlayerStates_;
        if(totalPlayerStates_ >= lastProgressReport_ + 25000000) {
            lastProgressReport_ = totalPlayerStates_;
            struct rusage usage{};
            getrusage(RUSAGE_SELF, &usage);
            const auto elapsed = std::chrono::duration_cast<std::chrono::seconds>(
                std::chrono::steady_clock::now() - solveStarted_).count();
            std::cerr << "PROGRESS states=" << totalPlayerStates_
                      << " live_memo=" << memo_.size()
                      << " peak_memo=" << peakMemoStates_
                      << " memo_allocated_bytes=" << memo_.allocatedBytes()
                      << " max_rss_kib=" << usage.ru_maxrss
                      << " elapsed_seconds=" << elapsed << std::endl;
        }

        Hand& active=hands[index];
        auto notePartitionRetry=[&]() {
            ++partitionRetries_;
            if(partitionRetries_%10000==0)
                std::cerr<<"recursive exact partitions completed: "<<partitionRetries_<<"\\n";
        };
        auto evaluateChild=[&](auto&& childFn)->Result {
            if(!isolateOutcomes)return childFn(false);
            // Keep memoized states shared across sibling actions while they fit.
            // If this child exceeds the live-state budget, discard the entire
            // incomplete action subtree and retry it with recursive partitions.
            try { return childFn(false); }
            catch(const PlayerStateBudgetExceeded&) {
                notePartitionRetry();
                clearMemo();
                return childFn(true);
            }
        };
        auto evaluateChance=[&](auto&& evaluateAll)->Result {
            if(!isolateOutcomes)return evaluateAll(0);
            for(const int groupSize:{0,4,2,1}) {
                clearMemo();
                try { return evaluateAll(groupSize); }
                catch(const PlayerStateBudgetExceeded&) {
                    if(groupSize==1)throw;
                    notePartitionRetry();
                }
            }
            throw PlayerStateBudgetExceeded();
        };
        const bool canResplit=static_cast<int>(hands.size())<rules_.maxHands&&left>=2;
        const bool aceLocked=active.locked;
        Result best{-std::numeric_limits<double>::infinity(),0};
        bool hasBest=false;

        // Standing is cheap and supplies the first exact lower bound.
        if(!aceLocked) {
            Result standValue=evaluateChild([&](bool partition) {
                HandGuard guard(active);
                active.done=true;
                return solveHands(hands,index+1,partition);
            });
            best=standValue;hasBest=true;
        }

        // Build a safe upper bound for every one-card chance outcome. Evaluating
        // the most restrictive outcomes first lets us stop a chance node once
        // its remaining maximum contribution cannot beat the incumbent.
        struct CardOutcome { int card; double probability; double upper; Hand next; };
        double otherBase=0;
        for(int i=0;i<static_cast<int>(hands.size());i++)if(i!=index)otherBase+=handUpperBound(hands[i]);
        const int slotsAfterDraw=std::max(0,std::min(rules_.maxHands-static_cast<int>(hands.size()),(left-1)/2));
        const double otherAfterDraw=otherBase+slotsAfterDraw*(rules_.das?2:1);
        constexpr double pruneMargin=1e-10;

        const bool canDouble=!aceLocked&&doubleAllowed(active);
        if(canDouble&&left>0) {
            std::array<CardOutcome,10> outcomes{};
            int outcomeCount=0;
            const int oldRaw=active.raw,oldAces=active.aces,oldCount=active.count,oldBet=active.bet;
            for(int card=0;card<10;card++)if(cs_[card]>0) {
                Hand next=active;
                next.raw=oldRaw+cardRaw(card);
                next.aces=oldAces+cardAce(card);
                next.count=oldCount+1;
                next.bet=oldBet*2;
                next.done=true;
                next.pair=0;
                const double probability=static_cast<double>(cs_[card])/left;
                outcomes[outcomeCount++]={card,probability,otherAfterDraw+handUpperBound(next),next};
            }
            std::sort(outcomes.begin(),outcomes.begin()+outcomeCount,[](const CardOutcome& a,const CardOutcome& b){
                if(a.upper!=b.upper)return a.upper<b.upper;
                return a.probability>b.probability;
            });
            double remainingUpper=0;
            for(int i=0;i<outcomeCount;i++)remainingUpper+=outcomes[i].probability*outcomes[i].upper;
            if(!hasBest||remainingUpper>best.ev-pruneMargin) {
                Result chance=evaluateChance([&](int partitionGroupSize) {
                    double ev=0,insurance=0;
                    bool complete=true;
                    double remainingUpperForPass=remainingUpper;
                    for(int i=0;i<outcomeCount;i++) {
                        if(hasBest&&ev+remainingUpperForPass<best.ev-pruneMargin){complete=false;break;}
                        const auto& outcome=outcomes[i];
                        if((partitionGroupSize>0)&&i%partitionGroupSize==0){clearMemo();}
                        Result child;
                        {
                            CardCountGuard cardGuard(cs_[outcome.card]);
                            HandGuard handGuard(active);
                            active=outcome.next;
                            child=solveHands(hands,index+1,(partitionGroupSize>0));
                        }
                        ev+=outcome.probability*child.ev;
                        insurance+=outcome.probability*child.insurance;
                        remainingUpperForPass-=outcome.probability*outcome.upper;
                    }
                    return complete?Result{ev,insurance}:Result{-std::numeric_limits<double>::infinity(),0.0};
                });
                if(chance.ev>best.ev){best=chance;hasBest=true;}
            }
        }

        if(!aceLocked&&left>0) {
            std::array<CardOutcome,10> outcomes{};
            int outcomeCount=0;
            const int oldRaw=active.raw,oldAces=active.aces,oldCount=active.count,oldBet=active.bet;
            for(int card=0;card<10;card++)if(cs_[card]>0) {
                Hand next=active;
                next.raw=oldRaw+cardRaw(card);
                next.aces=oldAces+cardAce(card);
                next.count=oldCount+1;
                next.bet=oldBet;
                next.done=handTotal(next.raw,next.aces)>=21;
                next.pair=0;
                const double probability=static_cast<double>(cs_[card])/left;
                outcomes[outcomeCount++]={card,probability,otherAfterDraw+handUpperBound(next),next};
            }
            std::sort(outcomes.begin(),outcomes.begin()+outcomeCount,[](const CardOutcome& a,const CardOutcome& b){
                if(a.upper!=b.upper)return a.upper<b.upper;
                return a.probability>b.probability;
            });
            double remainingUpper=0;
            for(int i=0;i<outcomeCount;i++)remainingUpper+=outcomes[i].probability*outcomes[i].upper;
            if(!hasBest||remainingUpper>best.ev-pruneMargin) {
                Result chance=evaluateChance([&](int partitionGroupSize) {
                    double ev=0,insurance=0;
                    bool complete=true;
                    double remainingUpperForPass=remainingUpper;
                    for(int i=0;i<outcomeCount;i++) {
                        if(hasBest&&ev+remainingUpperForPass<best.ev-pruneMargin){complete=false;break;}
                        const auto& outcome=outcomes[i];
                        if(partitionGroupSize>0&&i%partitionGroupSize==0){clearMemo();}
                        Result child;
                        {
                            CardCountGuard cardGuard(cs_[outcome.card]);
                            HandGuard handGuard(active);
                            active=outcome.next;
                            child=solveHands(hands,active.done?index+1:index,(partitionGroupSize>0));
                        }
                        ev+=outcome.probability*child.ev;
                        insurance+=outcome.probability*child.insurance;
                        remainingUpperForPass-=outcome.probability*outcome.upper;
                    }
                    return complete?Result{ev,insurance}:Result{-std::numeric_limits<double>::infinity(),0.0};
                });
                if(chance.ev>best.ev){best=chance;hasBest=true;}
            }
        }

        // Splits are the widest chance node (up to 100 ordered replacement
        // pairs). Keep the physical draw order and bound each pair outcome
        // independently before recursing into its exact continuation.
        if(active.count==2&&active.pair!=0&&canResplit&&(active.pair!=1||rules_.resplitAces)&&left>=2) {
            struct SplitOutcome {
                int first;
                int second;
                double probability;
                double upper;
                Hand firstHand;
                Hand secondHand;
            };
            std::array<SplitOutcome,100> outcomes{};
            int outcomeCount=0;
            const Hand original=active;
            double otherSplit=0;
            for(int i=0;i<static_cast<int>(hands.size());i++)if(i!=index)otherSplit+=handUpperBound(hands[i]);
            const int slotsAfterSplit=std::max(0,std::min(rules_.maxHands-static_cast<int>(hands.size())-1,(left-2)/2));
            otherSplit+=slotsAfterSplit*(rules_.das?2:1);
            for(int first=0;first<10;first++)if(cs_[first]>0) {
                const double pFirst=static_cast<double>(cs_[first])/left;
                for(int second=0;second<10;second++) {
                    const int availableSecond=cs_[second]-(first==second?1:0);
                    if(availableSecond<=0)continue;
                    const double probability=pFirst*static_cast<double>(availableSecond)/(left-1);
                    const bool aceSplit=original.pair==1;
                    const int firstRaw=original.pair+cardRaw(first),secondRaw=original.pair+cardRaw(second);
                    const int firstAces=(aceSplit?1:0)+cardAce(first),secondAces=(aceSplit?1:0)+cardAce(second);
                    const int firstTotal=handTotal(firstRaw,firstAces),secondTotal=handTotal(secondRaw,secondAces);
                    const bool firstPair=cardRaw(first)==original.pair,secondPair=cardRaw(second)==original.pair;
                    const bool locked=aceSplit&&rules_.splitAcesOneCard;
                    const bool firstCanResplit=locked&&firstPair&&rules_.resplitAces&&static_cast<int>(hands.size())+1<rules_.maxHands;
                    const bool secondCanResplit=locked&&secondPair&&rules_.resplitAces&&static_cast<int>(hands.size())+1<rules_.maxHands;
                    Hand firstHand{firstRaw,firstAces,2,original.bet,locked?!firstCanResplit:firstTotal>=21,locked,firstPair?original.pair:0};
                    Hand secondHand{secondRaw,secondAces,2,original.bet,locked?!secondCanResplit:secondTotal>=21,locked,secondPair?original.pair:0};
                    const double upper=otherSplit+handUpperBound(firstHand)+handUpperBound(secondHand);
                    outcomes[outcomeCount++]={first,second,probability,upper,firstHand,secondHand};
                }
            }
            std::sort(outcomes.begin(),outcomes.begin()+outcomeCount,[](const SplitOutcome& a,const SplitOutcome& b){
                if(a.upper!=b.upper)return a.upper<b.upper;
                return a.probability>b.probability;
            });
            double remainingUpper=0;
            for(int i=0;i<outcomeCount;i++)remainingUpper+=outcomes[i].probability*outcomes[i].upper;
            if(!hasBest||remainingUpper>best.ev-pruneMargin) {
                Result chance=evaluateChance([&](int partitionGroupSize) {
                    double ev=0,insurance=0;
                    bool complete=true;
                    double remainingUpperForPass=remainingUpper;
                    for(int i=0;i<outcomeCount;i++) {
                        if(hasBest&&ev+remainingUpperForPass<best.ev-pruneMargin){complete=false;break;}
                        const auto& outcome=outcomes[i];
                        if(partitionGroupSize>0&&i%partitionGroupSize==0){clearMemo();}
                        Result child;
                        {
                            CardCountGuard firstCard(cs_[outcome.first]);
                            CardCountGuard secondCard(cs_[outcome.second]);
                            SplitHandsGuard splitGuard(hands,index,original,outcome.firstHand,outcome.secondHand);
                            child=solveHands(hands,index,(partitionGroupSize>0));
                        }
                        ev+=outcome.probability*child.ev;
                        insurance+=outcome.probability*child.insurance;
                        remainingUpperForPass-=outcome.probability*outcome.upper;
                    }
                    return complete?Result{ev,insurance}:Result{-std::numeric_limits<double>::infinity(),0.0};
                });
                if(chance.ev>best.ev){best=chance;hasBest=true;}
            }
        }

        if(!hasBest)throw std::runtime_error("no legal action in split state");
        if(memo_.size()>=stateLimit_)throw PlayerStateBudgetExceeded();
        memo_.insert(key,best);
        peakMemoStates_=std::max(peakMemoStates_,memo_.size());
        peakMemoAllocatedBytes_=std::max(peakMemoAllocatedBytes_,memo_.allocatedBytes());
        return best;
    }
};

static bool selfTestRecursivePartition() {
    Counts counts{};
    counts[3]=12; counts[4]=12; // Two-rank finite shoe exercises sibling chance partitions on the compact dealer path.
    Rules rules;
    rules.maxHands=2;
    rules.das=true;
    rules.doubleAnyTwo=false;
    SplitSolver solver(8,6,counts,rules,2000000);
    const Result expected=solver.solve();
    solver.setStateLimitForTesting(32);
    const Result actual=solver.solve();
    if(solver.partitionRetries()==0) {
        std::cerr<<"recursive partition self-test did not trigger a retry\\n";
        return false;
    }
    if(solver.peakPlayerStates()>32 || solver.totalPlayerStates()<solver.playerStates()
        || solver.discardedPlayerStates()>solver.totalPlayerStates()
        || solver.peakMemoAllocatedBytes()==0) {
        std::cerr<<"recursive partition resource metrics are inconsistent: peak="
                 <<solver.peakPlayerStates()<<" total="<<solver.totalPlayerStates()
                 <<" player="<<solver.playerStates()<<" discarded="
                 <<solver.discardedPlayerStates()<<" bytes="<<solver.peakMemoAllocatedBytes()<<"\\n";
        return false;
    }
    const bool matches=std::isfinite(actual.ev)&&std::isfinite(expected.ev)
        &&std::abs(actual.ev-expected.ev)<1e-10
        &&std::abs(actual.insurance-expected.insurance)<1e-10;
    if(!matches)std::cerr<<"recursive partition EV mismatch: "<<actual.ev<<" vs "<<expected.ev<<"\\n";
    return matches;
}

int main(int argc,char** argv) {
    if(argc>1&&std::strcmp(argv[1],"--self-test-key")==0) {
        if(!selfTestDepletionRank()||!selfTestHandCardBound()||!selfTestMemoClear()||!selfTestScopedRollback()||!selfTestRecursivePartition()){std::cerr<<"native memo-key bound self-test failed\n";return 1;}
        std::cout<<"Combinatorial rank, hand bound, memo clears, rollback and forced recursive-partition differential tests passed.\n";
        return 0;
    }
    int decks=6,pair=8,up=6;
    if(argc>1)decks=std::atoi(argv[1]);
    if(argc>2)pair=std::atoi(argv[2]);
    if(argc>3)up=std::atoi(argv[3]);
    Rules rules;
    const bool customCounts=argc>=22;
    Counts cs{};
    if(customCounts){
        rules.maxHands=std::atoi(argv[4]);
        rules.das=std::atoi(argv[5])!=0;
        rules.splitAcesOneCard=std::atoi(argv[6])!=0;
        rules.resplitAces=std::atoi(argv[7])!=0;
        rules.h17=std::atoi(argv[8])!=0;
        rules.doubleAnyTwo=std::atoi(argv[9])!=0;
        rules.doubleMin=std::atoi(argv[10]);
        rules.doubleMax=std::atoi(argv[11]);
        for(int i=0;i<10;i++)cs[i]=std::atoi(argv[12+i]);
    }else{
        for(int i=0;i<9;i++)cs[i]=4*decks;
        cs[9]=16*decks;
        cs[pair==10?9:pair-1]-=2;
        cs[up==10?9:up-1]--;
        if(cs[pair==10?9:pair-1]<0||cs[up==10?9:up-1]<0){std::cerr<<"invalid shoe\n";return 2;}
    }
    int firstRankOnly=-1,secondRankMin=-1,secondRankMax=-1;
    if(customCounts&&argc>=24) {
        firstRankOnly=std::atoi(argv[22]);
        const int secondRank=std::atoi(argv[23]);
        if(secondRank>=0)secondRankMin=secondRankMax=secondRank;
    } else if(!customCounts&&argc>=7&&std::strcmp(argv[4],"--branch")==0) {
        firstRankOnly=std::atoi(argv[5]);
        const int secondRank=std::atoi(argv[6]);
        if(secondRank>=0)secondRankMin=secondRankMax=secondRank;
    } else if(!customCounts&&argc>=8&&std::strcmp(argv[4],"--branch-group")==0) {
        firstRankOnly=std::atoi(argv[5]);
        secondRankMin=std::atoi(argv[6]);
        secondRankMax=std::atoi(argv[7]);
    }
    if(firstRankOnly<-1||firstRankOnly>9||secondRankMin<-1||secondRankMin>9||secondRankMax<-1||secondRankMax>9
        ||((secondRankMin<0)!=(secondRankMax<0))||(secondRankMin>=0&&secondRankMin>secondRankMax)) {
        std::cerr<<"invalid root branch rank range\\n";
        return 2;
    }
    const auto start=std::chrono::steady_clock::now();
    try {
        SplitSolver solver(pair,up,cs,rules,0,firstRankOnly,secondRankMin,secondRankMax);
        const Result result=solver.solve();
        const auto elapsed=std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now()-start).count();
        std::cout.precision(17);
        std::cout<<"{\"firstRank\":"<<firstRankOnly<<",\"secondRankMin\":"<<secondRankMin<<",\"secondRankMax\":"<<secondRankMax<<",\"rootProbabilityMass\":"<<solver.rootProbabilityMass()<<",\"ev\":"<<result.ev<<",\"insuranceProbability\":"<<result.insurance
                 <<",\"milliseconds\":"<<elapsed<<",\"playerStates\":"<<solver.playerStates()
                 <<",\"totalPlayerStates\":"<<solver.totalPlayerStates()<<",\"peakMemoStates\":"<<solver.peakPlayerStates()<<",\"peakMemoAllocatedBytes\":"<<solver.peakMemoAllocatedBytes()<<",\"discardedPlayerStates\":"<<solver.discardedPlayerStates()<<",\"partitionRetries\":"<<solver.partitionRetries()<<",\"dealerCompositions\":"<<solver.dealerCompositions()<<",\"dealerNodes\":"<<solver.dealerNodes()
                 <<",\"dealerMaxDraws\":"<<solver.dealerMaxDraws()<<"}\n";
    } catch(const std::exception& e) {
        std::cerr<<"solver error: "<<e.what()<<"\n";
        return 1;
    }
    return 0;
}
