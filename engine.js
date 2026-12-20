const engine = (() => {
  'use strict';
  const SUITS = ['♠','♥','♦','♣'];
  const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const SUPPORTED_DECK_COUNTS = [1,2,4,6,8];
  const hiLo = rank => ['2','3','4','5','6'].includes(rank) ? 1 : ['10','J','Q','K','A'].includes(rank) ? -1 : 0;
  const value = rank => rank === 'A' ? 11 : ['K','Q','J'].includes(rank) ? 10 : Number(rank);
  function total(cards) {
    let sum = cards.reduce((n,c) => n + value(c.r), 0);
    let aces = cards.filter(c => c.r === 'A').length;
    while (sum > 21 && aces-- > 0) sum -= 10;
    return sum;
  }
  const isSoft = cards => cards.some(c => c.r === 'A') && cards.reduce((n,c) => n + (c.r === 'A' ? 1 : value(c.r)),0) + 10 <= 21;
  const isNatural = hand => !hand.fromSplit && hand.cards.length === 2 && total(hand.cards) === 21;
  const rankValue = rank => rank === 'A' ? 11 : ['10','J','Q','K'].includes(rank) ? 10 : Number(rank);
  const PROFILES = {
    france: {id:'france',name:'France — configuration ENHC · S17',decks:6,dealerSoft17:'stand',holeCard:false,noHoleCard:true,doubleMode:'any-two',doubleAfterSplit:true,surrender:false,blackjackPayout:1.5,splitAcesOneCard:true,resplitAces:false,splitByValue:true},
    usS17: {id:'usS17',name:'US-style — configuration S17 · carte fermée',decks:6,dealerSoft17:'stand',holeCard:true,noHoleCard:false,doubleMode:'any-two',doubleAfterSplit:true,surrender:false,blackjackPayout:1.5,splitAcesOneCard:true,resplitAces:false,splitByValue:false},
    usH17: {id:'usH17',name:'US-style — configuration H17 · carte fermée',decks:6,dealerSoft17:'hit',holeCard:true,noHoleCard:false,doubleMode:'any-two',doubleAfterSplit:true,surrender:false,blackjackPayout:1.5,splitAcesOneCard:true,resplitAces:false,splitByValue:false}
  };
  let activeBlackjackPayout=1.5,activeDoubleAfterSplit=true,activeMaxSplitHands=4,activeResplitAces=false,activeDoubleMode='any-two',activeSplitAcesOneCard=true,activeSurrender=false;
  const getProfile = id => ({...(PROFILES[id] || PROFILES.france),blackjackPayout:activeBlackjackPayout,doubleAfterSplit:activeDoubleAfterSplit,maxSplitHands:activeMaxSplitHands,resplitAces:activeResplitAces,doubleMode:activeDoubleMode,splitAcesOneCard:activeSplitAcesOneCard,surrender:activeSurrender});
  function setBlackjackPayout(value){const payout=Number(value);if(payout!==1.5&&payout!==1.2)throw new RangeError('Blackjack payout must be 3:2 or 6:5');activeBlackjackPayout=payout;return payout;}
  function setDoubleAfterSplit(value){if(typeof value!=='boolean')throw new TypeError('Double after split must be boolean');activeDoubleAfterSplit=value;return value;}
  function setMaxSplitHands(value){const max=Number(value);if(![2,3,4].includes(max))throw new RangeError('Maximum split hands must be 2, 3 or 4');activeMaxSplitHands=max;return max;}
  function setResplitAces(value){if(typeof value!=='boolean')throw new TypeError('Resplit aces setting must be boolean');activeResplitAces=value;return value;}
  function setDoubleMode(value){if(!['any-two','hard-9-11','hard-10-11'].includes(value))throw new RangeError('Double mode must be any-two, hard-9-11 or hard-10-11');activeDoubleMode=value;return value;}
  function setSplitAcesOneCard(value){if(typeof value!=='boolean')throw new TypeError('Split aces one-card setting must be boolean');activeSplitAcesOneCard=value;return value;}
  function setSurrender(value){if(typeof value!=='boolean')throw new TypeError('Late surrender setting must be boolean');activeSurrender=value;return value;}
  function doubleRuleAllows(cards,profileId='france',fromSplit=false){
    if(!Array.isArray(cards)||cards.length!==2)return false;
    const profile=getProfile(profileId);
    if(fromSplit&&!profile.doubleAfterSplit)return false;
    if(profile.doubleMode==='any-two')return true;
    if(isSoft(cards))return false;
    const hardTotal=cards.reduce((sum,card)=>sum+(card.r==='A'?1:rankValue(card.r)),0);
    return profile.doubleMode==='hard-9-11'?hardTotal>=9&&hardTotal<=11:hardTotal>=10&&hardTotal<=11;
  }
  function canDouble(cards,profileId='france',fromSplit=false){return Array.isArray(cards)&&cards.length===2&&doubleRuleAllows(cards,profileId,fromSplit);}
  function canSplit(cards,profileId='france'){
    if(!Array.isArray(cards)||cards.length!==2)return false;
    const p=getProfile(profileId);
    return p.splitByValue?rankValue(cards[0].r)===rankValue(cards[1].r):cards[0].r===cards[1].r;
  }
  function canResplitAces(cards,handCount,profileId='france',cardsLeft=0){
    const profile=getProfile(profileId);
    return Array.isArray(cards)&&cards.length===2&&cards.every(card=>card?.r==='A')&&
      Number.isInteger(handCount)&&handCount>=1&&handCount<profile.maxSplitHands&&
      Number.isInteger(cardsLeft)&&cardsLeft>=2&&profile.resplitAces;
  }
  function shuffle(cards, random=Math.random) {
    for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
    return cards;
  }
  function createShoe(random=Math.random,decks=6) {
    if(!SUPPORTED_DECK_COUNTS.includes(decks))throw new RangeError('Deck count must be one of 1, 2, 4, 6 or 8');
    const cards=[];
    for(let d=0;d<decks;d++) for(const s of SUITS) for(const r of RANKS) cards.push({r,s});
    shuffle(cards,random);
    cards.splice(0,5);
    // A single-deck shoe cannot keep a full deck in reserve.
    const cutAt=decks===1?Math.floor(random()*27):52+Math.floor(random()*27);
    cards.splice(Math.min(cutAt,cards.length),0,{cut:true});
    return cards;
  }
  // Reference chart: six decks, S17, DAS, no surrender. The table is a teaching baseline, not an ENHC-specific certified chart.
  function recommend(cards, dealerRank, profileId='france', fromSplit=false) {
    const profile=getProfile(profileId);
    if(!cards?.length || !dealerRank) return null;
    const up = dealerRank==='A'?11:rankValue(dealerRank);
    const vals=cards.map(c=>rankValue(c.r));
    const pair=canSplit(cards,profileId);
    const t=total(cards), soft=isSoft(cards);
    const d=(a,b)=>up>=a&&up<=b;
    const doubleOr=fallback=>canDouble(cards,profileId,fromSplit)?'double':fallback;
    if(pair) {
      const p=vals[0];
      if(p===11) return profile.noHoleCard && up===11 ? 'hit' : 'split';
      if(p===8) return profile.noHoleCard && (up===10||up===11) ? 'hit' : 'split';
      if(p===10) return 'stand';
      if(p===9) return (d(2,6)||up===8||up===9)?'split':'stand';
      if(p===7) return d(2,7)?'split':'hit';
      if(p===6) return d(2,6)?'split':'hit';
      if(p===5) return d(2,9)?doubleOr('hit'):'hit';
      if(p===4) return d(5,6)?'split':'hit';
      if(p===2||p===3) return d(2,7)?'split':'hit';
    }
    if(soft) {
      if(t===19) return profile.dealerSoft17==='hit' && up===6 ? doubleOr('stand') : 'stand';
      if(t>=20) return 'stand';
      if(t===18) return profile.dealerSoft17==='hit' && up===2 ? doubleOr('stand') : d(3,6)?doubleOr('stand'):(up===2||up===7||up===8)?'stand':'hit';
      if(t===17) return d(3,6)?doubleOr('hit'):'hit';
      if(t===15||t===16) return d(4,6)?doubleOr('hit'):'hit';
      if(t===13||t===14) return d(5,6)?doubleOr('hit'):'hit';
      return 'hit';
    }
    if(t>=17) return 'stand';
    if(t>=13) return d(2,6)?'stand':'hit';
    if(t===12) return d(4,6)?'stand':'hit';
    if(t===11) return up===11 ? (profile.dealerSoft17==='hit'?doubleOr('hit'):'hit') : (profile.noHoleCard&&up===10?'hit':doubleOr('hit'));
    if(t===10) return d(2,9)?doubleOr('hit'):'hit';
    if(t===9) return d(3,6)?doubleOr('hit'):'hit';
    return 'hit';
  }
  function dealerShouldHit(cards, profileId='france') {
    const t=total(cards);
    return t<17 || (t===17 && isSoft(cards) && getProfile(profileId).dealerSoft17==='hit');
  }
  // Exact next-card insurance EV from the current unseen-card distribution.
  // For hole-card games, the hidden dealer card is supplied separately because
  // it has left the shoe array. This snapshot is not the full ENHC insurance EV:
  // player draws occur before the dealer's second card is dealt in that mode.
  // EVs are net profit per insurance stake and per original player wager.
  function insuranceEV(remainingCards, hiddenCard=null) {
    if(!Array.isArray(remainingCards))return null;
    const unseen=hiddenCard?[...remainingCards,hiddenCard]:remainingCards;
    if(!unseen.length||unseen.some(card=>!card||!RANKS.includes(card.r)))return null;
    const tenValueCards=unseen.filter(card=>['10','J','Q','K'].includes(card.r)).length;
    const probability=tenValueCards/unseen.length;
    const evPerInsuranceUnit=3*probability-1;
    return {probability,tenValueCards,unseenCards:unseen.length,evPerInsuranceUnit,evPerInitialBet:evPerInsuranceUnit/2};
  }
  function nextActiveIndex(hands, active) {
    for(let step=1;step<=hands.length;step++){const index=(active+step)%hands.length;if(!hands[index].done)return index;}
    return -1;
  }
  function settle(hand,dealer) {
    const pt=total(hand.cards), dt=total(dealer);
    const pn=isNatural(hand), dn=dealer.length===2&&dt===21;
    if(pt>21) return 'lose';
    if(pn) return dn?'push':'blackjack';
    if(dn) return 'lose';
    if(dt>21||pt>dt) return 'win';
    if(pt<dt) return 'lose';
    return 'push';
  }

  // Exact finite-shoe EV with a hidden dealer card. The player does not know
  // the hole card: its rank remains a latent variable while player draws update
  // its posterior distribution. A successful peek excludes dealer-natural cards.
  function recommendHoleCardComposition(cards,dealerRank,remainingCards,hiddenCard,profile,fromSplit,allowSurrender=false) {
    if(!hiddenCard||!RANKS.includes(hiddenCard.r))return {action:recommend(cards,dealerRank,profile.id,fromSplit),source:'profile-chart-only'};
    const unseen=[...remainingCards,hiddenCard];
    if(unseen.some(card=>!card||!RANKS.includes(card.r)))return null;
    const counts=Array(10).fill(0);
    for(const card of unseen){const group=card.r==='A'?0:Math.min(9,rankValue(card.r)-1);counts[group]++;}
    if(counts.reduce((sum,n)=>sum+n,0)<2)return null;
    const upRaw=dealerRank==='A'?1:rankValue(dealerRank),upAces=dealerRank==='A'?1:0;
    const forbidden=dealerRank==='A'?9:rankValue(dealerRank)===10?0:-1;
    const hiddenGroup=hiddenCard.r==='A'?0:Math.min(9,rankValue(hiddenCard.r)-1);
    // This solver assumes a successful peek: the actual hidden card must not
    // be a natural-completing rank, not merely be omitted from the posterior.
    if(hiddenGroup===forbidden)return null;
    const allowedTotal=counts.reduce((sum,n,i)=>sum+(i===forbidden?0:n),0);
    if(!allowedTotal)return null;
    const dec=(source,index)=>{const next=source.slice();next[index]--;return next;};
    const cardRaw=i=>i===0?1:i===9?10:i+1;
    const cardAce=i=>i===0?1:0;
    const handTotal=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
    const initial=[];
    for(let i=0;i<counts.length;i++)if(i!==forbidden&&counts[i])initial.push({counts:dec(counts,i),holeRaw:cardRaw(i),holeAces:cardAce(i),weight:counts[i]/allowedTotal});
    const dealerOutcomeMemo=new Map(),playerMemo=new Map();
    function dealerOutcomeDistribution(cs,raw,aces){
      const value=handTotal(raw,aces),soft=aces>0&&raw+10<=21;
      // The successful peek excludes natural-completing hole-card scenarios.
      const key=cs.join(',')+'|'+value+'|'+(soft?1:0);
      if(dealerOutcomeMemo.has(key))return dealerOutcomeMemo.get(key);
      const distribution=new Float64Array(24);
      if(value>21)distribution[1]=1;
      else if(value>=17&&!(value===17&&soft&&profile.dealerSoft17==='hit'))distribution[value+2]=1;
      else{
        const left=cs.reduce((sum,n)=>sum+n,0);
        if(!left)distribution[value+2]=1;
        else for(let i=0;i<cs.length;i++)if(cs[i]){
          const next=dealerOutcomeDistribution(dec(cs,i),raw+cardRaw(i),aces+cardAce(i));
          const probability=cs[i]/left;
          for(let outcome=0;outcome<next.length;outcome++)distribution[outcome]+=probability*next[outcome];
        }
      }
      dealerOutcomeMemo.set(key,distribution);return distribution;
    }
    function dealerEV(cs,raw,aces,playerTotal){
      const distribution=dealerOutcomeDistribution(cs,raw,aces);
      let ev=0;
      for(let outcome=0;outcome<distribution.length;outcome++)if(distribution[outcome]){
        const natural=outcome===0,bust=outcome===1,dealerTotal=natural?21:bust?22:outcome-2;
        ev+=distribution[outcome]*(natural?-1:bust?1:dealerTotal>playerTotal?-1:dealerTotal<playerTotal?1:0);
      }
      return ev;
    }
    function standEV(scenarios,raw,aces){
      const playerTotal=handTotal(raw,aces);
      return scenarios.reduce((sum,s)=>sum+s.weight*dealerEV(s.counts,upRaw+s.holeRaw,upAces+s.holeAces,playerTotal),0);
    }
    function drawBranches(scenarios){
      const left=scenarios[0]?.counts.reduce((sum,n)=>sum+n,0)||0;
      if(!left)return [];
      const probabilities=Array(10).fill(0);
      for(const s of scenarios)for(let i=0;i<10;i++)if(s.counts[i])probabilities[i]+=s.weight*s.counts[i]/left;
      const branches=[];
      for(let i=0;i<10;i++)if(probabilities[i]>0){
        const next=[];
        for(const s of scenarios)if(s.counts[i]){
          const joint=s.weight*s.counts[i]/left;
          next.push({...s,counts:dec(s.counts,i),weight:joint/probabilities[i]});
        }
        branches.push({index:i,probability:probabilities[i],scenarios:next});
      }
      return branches;
    }
    // All scenarios share one multiset of player draws. Given the fixed initial
    // unseen counts, it is recoverable from any scenario's hole-card group and
    // remaining counts; key on that multiset instead of serializing every posterior.
    const posteriorDrawKey=scenarios=>{
      const first=scenarios[0];
      if(!first)return '';
      const holeIndex=first.holeAces?0:Math.min(9,first.holeRaw-1);
      const draws=counts.map((n,i)=>n-(i===holeIndex?1:0)-first.counts[i]).join(',');
      return draws+'|'+scenarios.map(s=>s.holeRaw+':'+s.holeAces).join(';');
    };
    function bestAfterDraw(scenarios,raw,aces){
      const value=handTotal(raw,aces);if(value>21)return -1;
      // The draw multiset fully determines the latent hole-card posterior.
      const key=handTotal(raw,aces)+'|'+(aces>0&&raw+10<=21?1:0)+'|'+posteriorDrawKey(scenarios);
      if(playerMemo.has(key))return playerMemo.get(key);
      let best=standEV(scenarios,raw,aces),hit=0;
      for(const branch of drawBranches(scenarios)){const i=branch.index,nextRaw=raw+cardRaw(i),nextAces=aces+cardAce(i);hit+=branch.probability*(handTotal(nextRaw,nextAces)>21?-1:bestAfterDraw(branch.scenarios,nextRaw,nextAces));}
      best=Math.max(best,hit);playerMemo.set(key,best);return best;
    }
    let raw=0,aces=0;
    for(const card of cards){raw+=card.r==='A'?1:rankValue(card.r);if(card.r==='A')aces++;}
    const playerNatural=!fromSplit&&cards.length===2&&handTotal(raw,aces)===21;
    if(playerNatural)return {action:'stand',source:'composition',values:{stand:profile.blackjackPayout,hit:null,double:null}};
    const stand=standEV(initial,raw,aces);
    const doubleAllowed=doubleRuleAllows(cards,profile.id,fromSplit);
    let hit=0,double=doubleAllowed?0:null;
    for(const branch of drawBranches(initial)){
      const i=branch.index,nextRaw=raw+cardRaw(i),nextAces=aces+cardAce(i),value=handTotal(nextRaw,nextAces);
      hit+=branch.probability*(value>21?-1:bestAfterDraw(branch.scenarios,nextRaw,nextAces));
      if(doubleAllowed)double+=branch.probability*(value>21?-2:2*standEV(branch.scenarios,nextRaw,nextAces));
    }
    const surrender=profile.surrender&&allowSurrender&&!fromSplit&&cards.length===2&&!canSplit(cards,profile.id)?-0.5:null;
    const values={stand,hit,double};if(surrender!==null)values.surrender=surrender;let action='stand';
    if(hit>values[action]+1e-10)action='hit';
    if(cards.length===2&&doubleAllowed&&double>values[action]+1e-10)action='double';
    if(surrender!==null&&surrender>values[action]+1e-10)action='surrender';
    return {action,source:'composition',values};
  }
  // Exact joint split EV for hole-card games. The dealer hole card remains
  // latent to the player; every player draw updates the posterior over hole
  // card scenarios before the next decision.
  function recommendHoleCardSplitEV(cards,dealerRank,remainingCards,hiddenCard,profile){
    if(!hiddenCard||!RANKS.includes(hiddenCard.r)||!Array.isArray(remainingCards))return null;
    const unseen=[...remainingCards,hiddenCard];
    if(unseen.some(card=>!card||!RANKS.includes(card.r)))return null;
    // Keep only ranks that can recreate the split pair as distinct categories.
    // Every other rank is grouped by blackjack value: its exact identity cannot
    // affect a later player decision, while dealer settlement uses values only.
    const pairRank=cards[0].r,pairValue=rankValue(pairRank);
    const categories=[],categoryByRank=new Map();
    for(const rank of RANKS){
      const pair=profile.splitByValue?rankValue(rank)===pairValue:rank===pairRank;
      const raw=rank==='A'?1:rankValue(rank);
      const key=pair?'pair':`value:${raw}`;
      let index=categories.findIndex(category=>category.key===key);
      if(index<0){index=categories.length;categories.push({key,raw,aces:rank==='A'?1:0,pair});}
      categoryByRank.set(rank,index);
    }
    const counts=Array(categories.length).fill(0);
    for(const card of unseen)counts[categoryByRank.get(card.r)]++;
    const forbidden=categories.flatMap((category,index)=>
      (dealerRank==='A'&&category.raw===10)||(rankValue(dealerRank)===10&&category.raw===1)?[index]:[]);
    const hiddenIndex=categoryByRank.get(hiddenCard.r);
    if(forbidden.includes(hiddenIndex))return null;
    const allowedTotal=counts.reduce((sum,n,i)=>sum+(forbidden.includes(i)?0:n),0);
    if(allowedTotal<1||unseen.length<3)return null;
    const dec=(source,index)=>{const next=source.slice();next[index]--;return next;};
    const cardRaw=i=>categories[i].raw;
    const cardAce=i=>categories[i].aces;
    const rankRaw=r=>r==='A'?1:rankValue(r);
    const handTotal=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
    const dealerRaw=dealerRank==='A'?1:rankValue(dealerRank),dealerAces=dealerRank==='A'?1:0;
    const initial=[];
    for(let i=0;i<counts.length;i++)if(!forbidden.includes(i)&&counts[i])initial.push({counts:dec(counts,i),holeIndex:i,weight:counts[i]/allowedTotal});
    const MAX_STATES=250000;
    let states=0,overflow=false;
    const playerMemo=new Map(),dealerMemo=new Map();
    // Posterior weights are determined by each hole-card category and remaining
    // counts. Excluding their floating representation reuses equivalent states
    // reached through different draw orders without rounding or approximating EV.
    // The scenario set and posterior are determined by the common player draw vector.
    const scenarioKey=scenarios=>{
      const first=scenarios[0];
      if(!first)return '';
      const draws=counts.map((n,i)=>n-(i===first.holeIndex?1:0)-first.counts[i]).join(',');
      return draws+'|'+scenarios.map(s=>s.holeIndex).join(',');
    };
    function drawBranches(scenarios,left){
      if(!left)return [];
      const probabilities=Array(counts.length).fill(0);
      for(const scenario of scenarios){
        for(let i=0;i<counts.length;i++)if(scenario.counts[i])probabilities[i]+=scenario.weight*scenario.counts[i]/left;
      }
      const branches=[];
      for(let i=0;i<counts.length;i++)if(probabilities[i]>0){
        const next=[];
        for(const scenario of scenarios)if(scenario.counts[i]){
          const joint=scenario.weight*scenario.counts[i]/left;
          next.push({...scenario,counts:dec(scenario.counts,i),weight:joint/probabilities[i]});
        }
        branches.push({index:i,probability:probabilities[i],scenarios:next});
      }
      return branches;
    }
    function payout(hands,dealerTotal,dealerBust,dealerNatural){
      // Per-hand settlements are additive; hand order cannot affect the total.
      // Avoid copying and sorting the hands for every terminal dealer state.
      let result=0;
      for(let i=0;i<hands.length;i++){
        const hand=hands[i],player=handTotal(hand.raw,hand.aces);
        if(player>21||dealerNatural||(!dealerBust&&player<dealerTotal))result-=hand.bet;
        else if(dealerBust||player>dealerTotal)result+=hand.bet;
      }
      return result;
    }
    function dealerScenarioEV(cs,holeIndex,hands,cardsLeft){
      const raw=dealerRaw+cardRaw(holeIndex),aces=dealerAces+cardAce(holeIndex);
      function recurse(shoe,playerHands,dRaw,dAces,n,cardsLeft){
        const finals=playerHands.map(h=>Math.min(handTotal(h.raw,h.aces),22)+':'+h.bet).sort().join(';');
        const dealerCounts=Array(10).fill(0);
        for(let i=0;i<shoe.length;i++)dealerCounts[categories[i].raw-1]+=shoe[i];
        const key=dealerCounts.join(',')+'|'+handTotal(dRaw,dAces)+'|'+(dAces>0&&dRaw+10<=21?1:0)+'|'+finals;
        if(dealerMemo.has(key))return dealerMemo.get(key);
        if(++states>MAX_STATES){overflow=true;return null;}
        if(playerHands.every(h=>handTotal(h.raw,h.aces)>21)){
          const result=-playerHands.reduce((sum,h)=>sum+h.bet,0);dealerMemo.set(key,result);return result;
        }
        const value=handTotal(dRaw,dAces),soft=dAces>0&&dRaw+10<=21;
        if(value>21){const result=payout(playerHands,value,true,false);dealerMemo.set(key,result);return result;}
        const mustHit=value<17||(value===17&&soft&&profile.dealerSoft17==='hit');
        if(!mustHit){
          const natural=n===2&&value===21;
          const result=payout(playerHands,value,false,natural);dealerMemo.set(key,result);return result;
        }
        const left=cardsLeft;
        if(!left){const result=payout(playerHands,value,false,false);dealerMemo.set(key,result);return result;}
        let ev=0;
        // Once player decisions are terminal, 10/J/Q/K are interchangeable
        // dealer draws. Aggregate their probability into one branch instead
        // of evaluating four identical successor states.
        for(let raw=1;raw<=10;raw++){
          let amount=0,representative=-1;
          for(let i=0;i<shoe.length;i++)if(categories[i].raw===raw&&shoe[i]){
            amount+=shoe[i];
            if(representative<0)representative=i;
          }
          if(!amount)continue;
          const next=recurse(dec(shoe,representative),playerHands,dRaw+raw,dAces+(raw===1?1:0),n+1,cardsLeft-1);
          if(next===null)return null;
          ev+=(amount/left)*next;
        }
        dealerMemo.set(key,ev);return ev;
      }
      return recurse(cs,hands,raw,aces,2,cardsLeft);
    }
    function dealerJointEV(scenarios,hands,cardsLeft){
      let ev=0;
      for(const scenario of scenarios){
        const value=dealerScenarioEV(scenario.counts,scenario.holeIndex,hands,cardsLeft);
        if(value===null)return null;
        ev+=scenario.weight*value;
      }
      return ev;
    }
    function canDouble(hand){
      if(hand.count!==2||!profile.doubleAfterSplit||hand.locked)return false;
      if(profile.doubleMode==='any-two')return true;
      const soft=hand.aces>0&&hand.raw+10<=21;
      if(soft)return false;
      if(profile.doubleMode==='hard-9-11')return hand.raw>=9&&hand.raw<=11;
      if(profile.doubleMode==='hard-10-11')return hand.raw>=10&&hand.raw<=11;
      return false;
    }
    function makeChild(pairRank,drawIndex,bet,resultingHandsCount,cardsLeftAfterSplit){
      const baseRank=rankRaw(pairRank),aceSplit=pairRank==='A',raw=baseRank+cardRaw(drawIndex),aces=(aceSplit?1:0)+cardAce(drawIndex);
      const pair=categories[drawIndex].pair,locked=aceSplit&&profile.splitAcesOneCard;
      const canResplit=aceSplit&&pair&&profile.resplitAces&&resultingHandsCount<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
      const value=handTotal(raw,aces);
      return {raw,aces,count:2,bet,done:locked?!canResplit:value>=21,locked,pairRank:pair?pairRank:null};
    }
    function splitBranch(hands,index,scenarios,initialSplit=false,cardsLeft){
      const hand=hands[index],pairRank=hand.pairRank,left=cardsLeft;
      if(pairRank===null||(!initialSplit&&pairRank==='A'&&!profile.resplitAces)||hands.length>=profile.maxSplitHands||left<2)return null;
      let ev=0;
      for(const first of drawBranches(scenarios,left)){
        for(const second of drawBranches(first.scenarios,left-1)){
          const resultingHandsCount=hands.length+1;
          const cardsLeftAfterSplit=left-2;
          const firstHand=makeChild(pairRank,first.index,hand.bet,resultingHandsCount,cardsLeftAfterSplit);
          const secondHand=makeChild(pairRank,second.index,hand.bet,resultingHandsCount,cardsLeftAfterSplit);
          const nextHands=hands.slice();nextHands.splice(index,1,firstHand,secondHand);
          const value=solveHands(nextHands,index,second.scenarios,cardsLeftAfterSplit);
          if(value===null)return null;
          ev+=first.probability*second.probability*value;
        }
      }
      return ev;
    }
    function solveHands(hands,activeIndex,scenarios,cardsLeft){
      let index=activeIndex;
      const availableForResplit=cardsLeft;
      while(index<hands.length){
        const hand=hands[index];
        const lockedAceCannotResplit=hand.locked&&(hand.pairRank!=='A'||!profile.resplitAces||hands.length>=profile.maxSplitHands||availableForResplit<2);
        if(hand.done||handTotal(hand.raw,hand.aces)>=21||lockedAceCannotResplit)index++;
        else break;
      }
      if(index>=hands.length)return dealerJointEV(scenarios,hands,cardsLeft);
      // Completed hands no longer make decisions: only their final total and wager
      // affect settlement. Sort that prefix to merge equivalent hand-order paths.
      const completedKey=hands.slice(0,index).map(h=>Math.min(handTotal(h.raw,h.aces),22)+':'+h.bet).sort().join(';');
      const pendingKey=hands.slice(index).map(h=>{const value=handTotal(h.raw,h.aces),canResplit=hands.length<profile.maxSplitHands&&cardsLeft>=2,lockedCannotResplit=h.locked&&(h.pairRank!=='A'||!profile.resplitAces||!canResplit);if(h.done||value>=21||lockedCannotResplit)return 'T:'+Math.min(value,22)+':'+h.bet;const pair=h.pairRank!==null&&canResplit&&(h.pairRank!=='A'||profile.resplitAces)?h.pairRank:'',countKey=canDouble(h)||pair!==''?Math.min(h.count,3):0;return [value,h.aces>0&&h.raw+10<=21?1:0,countKey,h.bet,0,pair,h.locked?1:0].join(':');}).join(';');
      const key=scenarioKey(scenarios)+'|'+index+'|'+completedKey+'|'+pendingKey;
      if(playerMemo.has(key))return playerMemo.get(key);
      if(++states>MAX_STATES){overflow=true;return null;}
      const hand=hands[index],locked=!!hand.locked;
      let best=null;
      if(!locked){
        const stood=hands.slice();stood[index]={...hand,done:true};
        best=solveHands(stood,index+1,scenarios,cardsLeft);
        if(best===null)return null;
      }
      const left=cardsLeft;
      if(left&&!locked){
        let hit=0,double=0;const doubleAllowed=canDouble(hand);
        for(const branch of drawBranches(scenarios,cardsLeft)){
          const raw=hand.raw+cardRaw(branch.index),aces=hand.aces+cardAce(branch.index),value=handTotal(raw,aces);
          const drawn={...hand,raw,aces,count:hand.count+1,done:value>=21,pairRank:null,locked:false};
          const hitHands=hands.slice();hitHands[index]=drawn;
          const hitValue=solveHands(hitHands,drawn.done?index+1:index,branch.scenarios,cardsLeft-1);
          if(hitValue===null)return null;
          hit+=branch.probability*hitValue;
          if(doubleAllowed){
            const doubleHands=hands.slice();doubleHands[index]={...drawn,bet:hand.bet*2,done:true};
            const doubleValue=solveHands(doubleHands,index+1,branch.scenarios,cardsLeft-1);
            if(doubleValue===null)return null;
            double+=branch.probability*doubleValue;
          }
        }
        best=Math.max(best,hit);
        if(doubleAllowed)best=Math.max(best,double);
      }
      const acePair=hand.pairRank==='A';
      const mayResplit=hand.count===2&&hand.pairRank!==null&&(!acePair||profile.resplitAces)&&hands.length<profile.maxSplitHands&&left>=2;
      if(mayResplit){
        const split=splitBranch(hands,index,scenarios,false,cardsLeft);
        if(split===null)return null;
        best=best===null?split:Math.max(best,split);
      }
      playerMemo.set(key,best);return best;
    }
    const initialHand={raw:rankRaw(cards[0].r)+rankRaw(cards[1].r),aces:(cards[0].r==='A'?1:0)+(cards[1].r==='A'?1:0),count:2,bet:1,done:false,pairRank:cards[0].r,locked:false};
    const initialCardsLeft=initial[0]?.counts.reduce((sum,n)=>sum+n,0)||0;
    const split=splitBranch([initialHand],0,initial,true,initialCardsLeft);
    return {ev:overflow?null:split,cap:overflow};
  }
  // Exact live-table solver for hole-card/peek profiles. The hidden card
  // remains latent and its posterior is updated after every player draw.
  function recommendHoleCardTableComposition(tableHands,activeIndex,dealerRank,remainingCards,hiddenCard,profileId='usS17'){
    const profile=getProfile(profileId);
    if(!profile.holeCard||!Array.isArray(tableHands)||!tableHands.length||!Number.isInteger(activeIndex)||activeIndex<0||activeIndex>=tableHands.length||!dealerRank||!Array.isArray(remainingCards)||!hiddenCard||!RANKS.includes(hiddenCard.r))return {source:'table-split-unsupported'};
    const activeInput=tableHands[activeIndex];
    if(!activeInput||!Array.isArray(activeInput.cards)||!activeInput.cards.length||!activeInput.fromSplit)return {source:'table-split-unsupported'};
    const activeAcePair=activeInput.cards.length===2&&activeInput.cards.every(c=>c.r==='A');
    if(activeAcePair&&!profile.resplitAces&&activeInput.locked)return {source:'table-split-unsupported'};
    const unseen=[...remainingCards,hiddenCard];
    if(unseen.some(card=>!card||!RANKS.includes(card.r)))return {source:'table-split-unsupported'};
    const counts=Array(13).fill(0);
    for(const card of unseen)counts[RANKS.indexOf(card.r)]++;
    const forbidden=dealerRank==='A'?[9,10,11,12]:rankValue(dealerRank)===10?[0]:[];
    if(forbidden.includes(RANKS.indexOf(hiddenCard.r)))return {source:'table-split-unsupported'};
    const allowedTotal=counts.reduce((sum,n,i)=>sum+(forbidden.includes(i)?0:n),0);
    if(allowedTotal<1)return {source:'table-split-unsupported'};
    const dec=(source,index)=>{const next=source.slice();next[index]--;return next;};
    const cardRaw=i=>i===0?1:i>=9?10:i+1;
    const cardAce=i=>i===0?1:0;
    const rankRaw=r=>r==='A'?1:rankValue(r);
    const handTotal=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
    const dealerRaw=dealerRank==='A'?1:rankValue(dealerRank),dealerAces=dealerRank==='A'?1:0;
    const initial=[];
    for(let i=0;i<counts.length;i++)if(!forbidden.includes(i)&&counts[i])initial.push({counts:dec(counts,i),holeIndex:i,weight:counts[i]/allowedTotal});
    const MAX_STATES=250000;
    let states=0,overflow=false;
    const playerMemo=new Map(),dealerMemo=new Map();
    // The hole-card posterior is fixed by the hidden-card category and
    // remaining counts; omit floating weights from this memoization key.
    // The scenario set and posterior are determined by the common player draw vector.
    const scenarioKey=scenarios=>{
      const first=scenarios[0];
      if(!first)return '';
      return counts.map((n,i)=>n-(i===first.holeIndex?1:0)-first.counts[i]).join(',');
    };
    function drawBranches(scenarios,cardsLeft){
      if(!cardsLeft)return [];
      const probabilities=Array(counts.length).fill(0);
      for(const scenario of scenarios){
        for(let i=0;i<counts.length;i++)if(scenario.counts[i])probabilities[i]+=scenario.weight*scenario.counts[i]/cardsLeft;
      }
      const branches=[];
      for(let i=0;i<counts.length;i++)if(probabilities[i]>0){
        const next=[];
        for(const scenario of scenarios)if(scenario.counts[i]){
          const joint=scenario.weight*scenario.counts[i]/cardsLeft;
          next.push({...scenario,counts:dec(scenario.counts,i),weight:joint/probabilities[i]});
        }
        branches.push({index:i,probability:probabilities[i],scenarios:next});
      }
      return branches;
    }
    function payout(hands,dealerTotal,dealerBust,dealerNatural){
      let result=0;
      const ordered=hands.slice().sort((a,b)=>Math.min(handTotal(a.raw,a.aces),22)-Math.min(handTotal(b.raw,b.aces),22)||a.bet-b.bet);
      for(const hand of ordered){
        const player=handTotal(hand.raw,hand.aces);
        if(player>21||dealerNatural||(!dealerBust&&player<dealerTotal))result-=hand.bet;
        else if(dealerBust||player>dealerTotal)result+=hand.bet;
      }
      return result;
    }
    function dealerScenarioEV(cs,holeIndex,hands,cardsLeft){
      const raw=dealerRaw+cardRaw(holeIndex),aces=dealerAces+cardAce(holeIndex);
      function recurse(shoe,playerHands,dRaw,dAces,n,cardsLeft){
        const finals=playerHands.map(h=>Math.min(handTotal(h.raw,h.aces),22)+':'+h.bet).sort().join(';');
        const dealerCounts=shoe.slice(0,9).concat(shoe[9]+shoe[10]+shoe[11]+shoe[12]);
        const key=dealerCounts.join(',')+'|'+handTotal(dRaw,dAces)+'|'+(dAces>0&&dRaw+10<=21?1:0)+'|'+finals;
        if(dealerMemo.has(key))return dealerMemo.get(key);
        if(++states>MAX_STATES){overflow=true;return null;}
        if(playerHands.every(h=>handTotal(h.raw,h.aces)>21)){
          const result=-playerHands.reduce((sum,h)=>sum+h.bet,0);dealerMemo.set(key,result);return result;
        }
        const value=handTotal(dRaw,dAces),soft=dAces>0&&dRaw+10<=21;
        if(value>21){const result=payout(playerHands,value,true,false);dealerMemo.set(key,result);return result;}
        const mustHit=value<17||(value===17&&soft&&profile.dealerSoft17==='hit');
        if(!mustHit){const result=payout(playerHands,value,false,n===2&&value===21);dealerMemo.set(key,result);return result;}
        const left=cardsLeft;
        if(!left){const result=payout(playerHands,value,false,false);dealerMemo.set(key,result);return result;}
        let ev=0;
        // Once player decisions are terminal, 10/J/Q/K are interchangeable
        // dealer draws. Aggregate their probability into one branch instead
        // of evaluating four identical successor states.
        for(let i=0;i<9;i++)if(shoe[i]){
          const next=recurse(dec(shoe,i),playerHands,dRaw+cardRaw(i),dAces+cardAce(i),n+1,cardsLeft-1);
          if(next===null)return null;
          ev+=(shoe[i]/left)*next;
        }
        const tenCount=shoe[9]+shoe[10]+shoe[11]+shoe[12];
        if(tenCount){
          let tenIndex=9;while(!shoe[tenIndex])tenIndex++;
          const next=recurse(dec(shoe,tenIndex),playerHands,dRaw+10,dAces,n+1,cardsLeft-1);
          if(next===null)return null;
          ev+=(tenCount/left)*next;
        }
        dealerMemo.set(key,ev);return ev;
      }
      return recurse(cs,hands,raw,aces,2,cardsLeft);
    }
    function dealerJointEV(scenarios,hands,cardsLeft){
      let ev=0;
      for(const scenario of scenarios){
        const value=dealerScenarioEV(scenario.counts,scenario.holeIndex,hands,cardsLeft);
        if(value===null)return null;
        ev+=scenario.weight*value;
      }
      return ev;
    }
    const initialCardsLeft=initial[0]?.counts.reduce((sum,n)=>sum+n,0)||0;
    const unit=Number(activeInput.bet);
    if(!Number.isFinite(unit)||unit<=0)return {source:'table-split-unsupported'};
    const hands=tableHands.map(input=>{
      if(!input||!Array.isArray(input.cards)||!input.cards.length||input.cards.some(c=>!c||!RANKS.includes(c.r)))return null;
      const raw=input.cards.reduce((sum,c)=>sum+rankRaw(c.r),0),aces=input.cards.filter(c=>c.r==='A').length;
      const acePair=input.cards.length===2&&input.cards.every(c=>c.r==='A');
      const pair=input.cards.length===2&&canSplit(input.cards,profileId);
      const pairRank=pair&&(!acePair||profile.resplitAces)?input.cards[0].r:null;
      const bet=Number(input.bet);
      if(!Number.isFinite(bet)||bet<=0)return null;
      const locked=!!input.locked,canResplit=acePair&&profile.resplitAces&&tableHands.length<profile.maxSplitHands&&initialCardsLeft>=2;
      return {raw,aces,count:input.cards.length,bet:bet/unit,done:!!input.done||(locked&&!canResplit)||handTotal(raw,aces)>=21,locked,pairRank};
    });
    if(hands.some(h=>!h))return {source:'table-split-unsupported'};
    function canDouble(hand){
      if(hand.count!==2||!profile.doubleAfterSplit||hand.locked)return false;
      if(profile.doubleMode==='any-two')return true;
      const soft=hand.aces>0&&hand.raw+10<=21;
      if(soft)return false;
      if(profile.doubleMode==='hard-9-11')return hand.raw>=9&&hand.raw<=11;
      if(profile.doubleMode==='hard-10-11')return hand.raw>=10&&hand.raw<=11;
      return false;
    }
    function makeChild(pairRank,drawIndex,bet,resultingHandsCount,cardsLeftAfterSplit){
      const baseRank=rankRaw(pairRank),aceSplit=pairRank==='A',raw=baseRank+cardRaw(drawIndex),aces=(aceSplit?1:0)+cardAce(drawIndex);
      const pair=(profile.splitByValue?rankValue(RANKS[drawIndex])===rankValue(pairRank):RANKS[drawIndex]===pairRank),locked=aceSplit&&profile.splitAcesOneCard;
      const canResplit=aceSplit&&pair&&profile.resplitAces&&resultingHandsCount<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
      const value=handTotal(raw,aces);
      return {raw,aces,count:2,bet,done:locked?!canResplit:value>=21,locked,pairRank:pair?pairRank:null};
    }
    function splitBranch(allHands,index,scenarios,cardsLeft){
      const hand=allHands[index],pairRank=hand.pairRank,left=cardsLeft;
      if(pairRank===null||(pairRank==='A'&&!profile.resplitAces)||allHands.length>=profile.maxSplitHands||left<2)return null;
      let ev=0;
      for(const first of drawBranches(scenarios,left)){
        for(const second of drawBranches(first.scenarios,left-1)){
          const resultingHandsCount=allHands.length+1;
          const cardsLeftAfterSplit=left-2;
          const firstHand=makeChild(pairRank,first.index,hand.bet,resultingHandsCount,cardsLeftAfterSplit);
          const secondHand=makeChild(pairRank,second.index,hand.bet,resultingHandsCount,cardsLeftAfterSplit);
          const nextHands=allHands.slice();nextHands.splice(index,1,firstHand,secondHand);
          const value=solveHands(nextHands,index,second.scenarios,cardsLeftAfterSplit);
          if(value===null)return null;
          ev+=first.probability*second.probability*value;
        }
      }
      return ev;
    }
    function solveHands(allHands,active,scenarios,cardsLeft){
      let index=active;
      while(index<allHands.length){
        const hand=allHands[index];
        const lockedAceCannotResplit=hand.locked&&(hand.pairRank!=='A'||!profile.resplitAces||allHands.length>=profile.maxSplitHands||cardsLeft<2);
        if(hand.done||handTotal(hand.raw,hand.aces)>=21||lockedAceCannotResplit)index++;
        else break;
      }
      if(index>=allHands.length)return dealerJointEV(scenarios,allHands,cardsLeft);
      // The completed prefix is settlement-only; preserve its multiset, not order.
      const completedKey=allHands.slice(0,index).map(h=>Math.min(handTotal(h.raw,h.aces),22)+':'+h.bet).sort().join(';');
      const pendingKey=allHands.slice(index).map(h=>{const value=handTotal(h.raw,h.aces),canResplit=allHands.length<profile.maxSplitHands&&cardsLeft>=2,lockedCannotResplit=h.locked&&(h.pairRank!=='A'||!profile.resplitAces||!canResplit);if(h.done||value>=21||lockedCannotResplit)return 'T:'+Math.min(value,22)+':'+h.bet;const pair=h.pairRank!==null&&canResplit&&(h.pairRank!=='A'||profile.resplitAces)?h.pairRank:'',countKey=canDouble(h)||pair!==''?Math.min(h.count,3):0;return [value,h.aces>0&&h.raw+10<=21?1:0,countKey,h.bet,0,pair,h.locked?1:0].join(':');}).join(';');
      const key=scenarioKey(scenarios)+'|'+index+'|'+completedKey+'|'+pendingKey;
      if(playerMemo.has(key))return playerMemo.get(key);
      if(++states>MAX_STATES){overflow=true;return null;}
      const hand=allHands[index],locked=!!hand.locked;
      let best=null;
      if(!locked){
        const stood=allHands.slice();stood[index]={...hand,done:true};
        best=solveHands(stood,index+1,scenarios,cardsLeft);
        if(best===null)return null;
      }
      const left=cardsLeft;
      if(left&&!locked){
        let hit=0,double=0;const doubleAllowed=canDouble(hand);
        for(const branch of drawBranches(scenarios,cardsLeft)){
          const raw=hand.raw+cardRaw(branch.index),aces=hand.aces+cardAce(branch.index),value=handTotal(raw,aces);
          const drawn={...hand,raw,aces,count:hand.count+1,done:value>=21,pairRank:null,locked:false};
          const hitHands=allHands.slice();hitHands[index]=drawn;
          const hitValue=solveHands(hitHands,drawn.done?index+1:index,branch.scenarios,cardsLeft-1);
          if(hitValue===null)return null;
          hit+=branch.probability*hitValue;
          if(doubleAllowed){
            const doubleHands=allHands.slice();doubleHands[index]={...drawn,bet:hand.bet*2,done:true};
            const doubleValue=solveHands(doubleHands,index+1,branch.scenarios,cardsLeft-1);
            if(doubleValue===null)return null;
            double+=branch.probability*doubleValue;
          }
        }
        best=Math.max(best,hit);
        if(doubleAllowed)best=Math.max(best,double);
      }
      const acePair=hand.pairRank==='A';
      const mayResplit=hand.count===2&&hand.pairRank!==null&&(!acePair||profile.resplitAces)&&allHands.length<profile.maxSplitHands&&left>=2;
      if(mayResplit){
        const split=splitBranch(allHands,index,scenarios,cardsLeft);
        if(split===null)return null;
        best=best===null?split:Math.max(best,split);
      }
      playerMemo.set(key,best);return best;
    }
    function rootAction(action){
      const hand=hands[activeIndex],left=initialCardsLeft;
      if(action==='stand'){if(hand.locked)return null;const next=hands.slice();next[activeIndex]={...hand,done:true};return solveHands(next,activeIndex+1,initial,left);}
      if(action==='split'){
        if(hand.pairRank===null||(hand.pairRank==='A'&&!profile.resplitAces)||hands.length>=profile.maxSplitHands||left<2)return null;
        return splitBranch(hands,activeIndex,initial,left);
      }
      if(action==='hit'||action==='double'){
        if(hand.locked||(action==='double'&&!canDouble(hand))||!left)return null;
        let ev=0;
        for(const branch of drawBranches(initial,left)){
          const raw=hand.raw+cardRaw(branch.index),aces=hand.aces+cardAce(branch.index),value=handTotal(raw,aces);
          const nextHands=hands.slice();nextHands[activeIndex]={...hand,raw,aces,count:hand.count+1,bet:action==='double'?hand.bet*2:hand.bet,done:action==='double'||value>=21,pairRank:null,locked:false};
          const result=solveHands(nextHands,action==='hit'&&value<21?activeIndex:activeIndex+1,branch.scenarios,left-1);
          if(result===null)return null;
          ev+=branch.probability*result;
        }
        return ev;
      }
      return null;
    }
    const activeHand=hands[activeIndex],acePairNow=activeHand.pairRank==='A';
    const canSplitNow=activeHand.pairRank!==null&&(!acePairNow||profile.resplitAces)&&hands.length<profile.maxSplitHands&&initialCardsLeft>=2;
    const values={stand:activeHand.locked?null:rootAction('stand'),hit:activeHand.locked?null:rootAction('hit'),double:!activeHand.locked&&canDouble(activeHand)?rootAction('double'):null};
    values.split=canSplitNow?rootAction('split'):null;
    if(overflow||(!activeHand.locked&&(values.stand===null||values.hit===null||(canDouble(activeHand)&&values.double===null)))||(canSplitNow&&values.split===null))return {source:'table-split-cap'};
    if(activeHand.locked&&!canSplitNow)return {source:'table-split-unsupported'};
    let action=activeHand.locked?'split':'stand';
    if(values.hit!==null&&values.hit>values[action]+1e-10)action='hit';
    if(values.double!==null&&values.double>values[action]+1e-10)action='double';
    if(values.split!==null&&(values[action]===null||values.split>values[action]+1e-10))action='split';
    return {action,source:'table-split-composition',values};
  }
  // Exact live-table EV for a non-ace re-split decision. All current hands
  // are optimized jointly against one dealer outcome and one shared finite shoe.
  function recommendTableComposition(tableHands,activeIndex,dealerRank,remainingCards,profileId='france'){
    const profile=getProfile(profileId);
    if(!Array.isArray(tableHands)||!tableHands.length||!Number.isInteger(activeIndex)||activeIndex<0||activeIndex>=tableHands.length||!dealerRank||!Array.isArray(remainingCards))return null;
    if(!profile.noHoleCard||profile.dealerSoft17!=='stand')return {source:'table-split-unsupported'};
    const activeInput=tableHands[activeIndex];
    if(!activeInput||!Array.isArray(activeInput.cards)||activeInput.cards.length!==2||!activeInput.fromSplit||!canSplit(activeInput.cards,profileId))return {source:'table-split-unsupported'};
    const activeAcePair=activeInput.cards.every(c=>c.r==='A');
    if(activeAcePair&&!profile.resplitAces&&activeInput.locked)return {source:'table-split-unsupported'};
    if(tableHands.length>profile.maxSplitHands)return {source:'table-split-unsupported'};
    const MAX_STATES=250000;
    let states=0,overflow=false;
    const playerMemo=new Map(),dealerOutcomeMemo=new Map();
    const cardRaw=i=>i===0?1:i===9?10:i+1;
    const cardAce=i=>i===0?1:0;
    const rankRaw=r=>r==='A'?1:rankValue(r);
    const total=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
    const add=(cs,i)=>{const next=cs.slice();next[i]--;return next;};
    const counts=Array(10).fill(0);
    for(const c of remainingCards){
      if(!c||!RANKS.includes(c.r))return null;
      counts[c.r==='A'?0:Math.min(9,rankValue(c.r)-1)]++;
    }
    const left=counts.reduce((sum,n)=>sum+n,0);
    if(left<1)return null;
    const unit=Number(activeInput.bet);
    if(!Number.isFinite(unit)||unit<=0)return null;
    const hands=tableHands.map((input,index)=>{
      if(!input||!Array.isArray(input.cards)||!input.cards.length||input.cards.some(c=>!c||!RANKS.includes(c.r)))return null;
      const raw=input.cards.reduce((sum,c)=>sum+rankRaw(c.r),0);
      const aces=input.cards.filter(c=>c.r==='A').length;
      const acePair=input.cards.length===2&&input.cards.every(c=>c.r==='A');
      const pairValue=input.cards.length===2&&canSplit(input.cards,profileId)&&(!acePair||profile.resplitAces)?rankRaw(input.cards[0].r):null;
      const bet=Number(input.bet);
      if(!Number.isFinite(bet)||bet<=0)return null;
      const locked=!!input.locked;
      const aceCanResplit=acePair&&profile.resplitAces&&tableHands.length<profile.maxSplitHands&&left>=2;
      return {raw,aces,count:input.cards.length,bet:bet/unit,done:!!input.done||(locked&&!aceCanResplit)||total(raw,aces)>=21,pairValue,locked,fromSplit:!!input.fromSplit};
    });
    if(hands.some(h=>!h))return null;
    const dealerRaw=dealerRank==='A'?1:rankValue(dealerRank),dealerAces=dealerRank==='A'?1:0;
    function canDouble(hand){
      if(hand.count!==2||!profile.doubleAfterSplit||hand.locked)return false;
      if(profile.doubleMode==='any-two')return true;
      const soft=hand.aces>0&&hand.raw+10<=21;
      if(soft)return false;
      if(profile.doubleMode==='hard-9-11')return hand.raw>=9&&hand.raw<=11;
      if(profile.doubleMode==='hard-10-11')return hand.raw>=10&&hand.raw<=11;
      return false;
    }
    function payout(finalHands,dealerTotal,dealerBust,dealerNatural){
      let result=0;
      const ordered=finalHands.slice().sort((a,b)=>Math.min(total(a.raw,a.aces),22)-Math.min(total(b.raw,b.aces),22)||a.bet-b.bet);
      for(const hand of ordered){
        const playerTotal=total(hand.raw,hand.aces);
        if(playerTotal>21||dealerNatural||(!dealerBust&&playerTotal<dealerTotal))result-=hand.bet;
        else if(dealerBust||playerTotal>dealerTotal)result+=hand.bet;
      }
      return result;
    }
    function dealerOutcomeDistribution(cs,raw,aces,n,cardsLeft){
      const value=total(raw,aces),soft=aces>0&&raw+10<=21;
      const key=cs.join(',')+'|'+value+'|'+(soft?1:0)+'|'+Math.min(n,3);
      if(dealerOutcomeMemo.has(key))return dealerOutcomeMemo.get(key);
      if(++states>MAX_STATES){overflow=true;return null;}
      const distribution=new Float64Array(24);
      if(value>21)distribution[1]=1;
      else if(n===2&&value===21)distribution[0]=1;
      else if(value>=17)distribution[value+2]=1;
      else{
        if(!cardsLeft)distribution[value+2]=1;
        else for(let i=0;i<cs.length;i++)if(cs[i]){
          const nextCounts=add(cs,i);
          const next=dealerOutcomeDistribution(nextCounts,raw+cardRaw(i),aces+cardAce(i),n+1,cardsLeft-1);
          if(next===null)return null;
          const probability=cs[i]/cardsLeft;
          for(let outcome=0;outcome<next.length;outcome++)distribution[outcome]+=probability*next[outcome];
        }
      }
      dealerOutcomeMemo.set(key,distribution);return distribution;
    }
    function dealerEV(cs,raw,aces,n,finalHands,cardsLeft){
      if(finalHands.every(h=>total(h.raw,h.aces)>21))return -finalHands.reduce((sum,h)=>sum+h.bet,0);
      const distribution=dealerOutcomeDistribution(cs,raw,aces,n,cardsLeft);
      if(distribution===null)return null;
      let ev=0;
      for(let outcome=0;outcome<distribution.length;outcome++)if(distribution[outcome]){
        const natural=outcome===0,bust=outcome===1,dealerTotal=natural?21:bust?22:outcome-2;
        ev+=distribution[outcome]*payout(finalHands,dealerTotal,bust,natural);
      }
      return ev;
    }
    function solve(allHands,index,cs,cardsLeft){
      let cursor=index;
      while(cursor<allHands.length){
        const hand=allHands[cursor];
        const lockedAceCannotResplit=hand.locked&&(hand.pairValue!==1||!profile.resplitAces||allHands.length>=profile.maxSplitHands||cardsLeft<2);
        if(hand.done||total(hand.raw,hand.aces)>=21||lockedAceCannotResplit)cursor++;
        else break;
      }
      if(cursor>=allHands.length)return dealerEV(cs,dealerRaw,dealerAces,1,allHands,cardsLeft);
      // Completed hands are interchangeable once their decisions are over.
      const completedKey=allHands.slice(0,cursor).map(h=>Math.min(total(h.raw,h.aces),22)+':'+h.bet).sort().join(';');
      const pendingKey=allHands.slice(cursor).map(h=>{const value=total(h.raw,h.aces),canResplit=allHands.length<profile.maxSplitHands&&cardsLeft>=2,lockedCannotResplit=h.locked&&(h.pairValue!==1||!profile.resplitAces||!canResplit);if(h.done||value>=21||lockedCannotResplit)return 'T:'+Math.min(value,22)+':'+h.bet;const pair=h.pairValue!==null&&canResplit&&(h.pairValue!==1||profile.resplitAces)?h.pairValue:0,countKey=canDouble(h)||pair!==0?Math.min(h.count,3):0;return [value,h.aces>0&&h.raw+10<=21?1:0,countKey,h.bet,0,pair,h.locked?1:0].join(':');}).join(';');
      const key=cs.join(',')+'|'+cursor+'|'+completedKey+'|'+pendingKey;
      if(playerMemo.has(key))return playerMemo.get(key);
      if(++states>MAX_STATES){overflow=true;return null;}
      const hand=allHands[cursor],leftCards=cardsLeft;
      let best=null;
      if(!hand.locked){
        const stood=allHands.slice();stood[cursor]={...hand,done:true};
        best=solve(stood,cursor+1,cs,cardsLeft);
        if(best===null)return null;
      }
      if(leftCards&&!hand.locked){
        let hit=0,doubled=0;const doubleAllowed=canDouble(hand);
        for(let i=0;i<cs.length;i++)if(cs[i]){
          const probability=cs[i]/leftCards,nextCounts=add(cs,i);
          const raw=hand.raw+cardRaw(i),aces=hand.aces+cardAce(i),value=total(raw,aces);
          const drawn={...hand,raw,aces,count:hand.count+1,done:value>=21,pairValue:null};
          const hitHands=allHands.slice();hitHands[cursor]=drawn;
          const hitEV=solve(hitHands,drawn.done?cursor+1:cursor,nextCounts,cardsLeft-1);
          if(hitEV===null)return null;
          hit+=probability*hitEV;
          if(doubleAllowed){
            const doubleHands=allHands.slice();doubleHands[cursor]={...drawn,bet:hand.bet*2,done:true};
            const doubleEV=solve(doubleHands,cursor+1,nextCounts,cardsLeft-1);
            if(doubleEV===null)return null;
            doubled+=probability*doubleEV;
          }
        }
        best=Math.max(best,hit);
        if(doubleAllowed)best=Math.max(best,doubled);
      }
      const acePair=hand.count===2&&hand.pairValue===1;
      const mayResplit=hand.count===2&&hand.pairValue!==null&&(!acePair||profile.resplitAces)&&allHands.length<profile.maxSplitHands;
      if(mayResplit&&leftCards>=2){
        let resplit=0;
        for(let first=0;first<cs.length;first++)if(cs[first]){
          const afterFirst=add(cs,first),remaining=leftCards-1,pFirst=cs[first]/leftCards;
          for(let second=0;second<afterFirst.length;second++)if(afterFirst[second]){
            const afterSecond=add(afterFirst,second),probability=pFirst*(afterFirst[second]/remaining);
            const firstRaw=hand.pairValue+cardRaw(first),secondRaw=hand.pairValue+cardRaw(second);
            const aceSplit=hand.pairValue===1,firstAces=(aceSplit?1:0)+cardAce(first),secondAces=(aceSplit?1:0)+cardAce(second);
            const firstPair=cardRaw(first)===hand.pairValue,secondPair=cardRaw(second)===hand.pairValue;
            const firstLocked=aceSplit&&profile.splitAcesOneCard,secondLocked=aceSplit&&profile.splitAcesOneCard;
            const cardsLeftAfterSplit=leftCards-2;
            const firstCanResplit=aceSplit&&firstPair&&profile.resplitAces&&allHands.length+1<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
            const secondCanResplit=aceSplit&&secondPair&&profile.resplitAces&&allHands.length+1<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
            const firstHand={raw:firstRaw,aces:firstAces,count:2,bet:hand.bet,done:firstLocked?!firstCanResplit:total(firstRaw,firstAces)>=21,pairValue:firstPair?hand.pairValue:null,locked:firstLocked,fromSplit:true};
            const secondHand={raw:secondRaw,aces:secondAces,count:2,bet:hand.bet,done:secondLocked?!secondCanResplit:total(secondRaw,secondAces)>=21,pairValue:secondPair?hand.pairValue:null,locked:secondLocked,fromSplit:true};
            const nextHands=allHands.slice();nextHands.splice(cursor,1,firstHand,secondHand);
            const value=solve(nextHands,cursor,afterSecond,leftCards-2);
            if(value===null)return null;
            resplit+=probability*value;
          }
        }
        best=Math.max(best,resplit);
      }
      playerMemo.set(key,best);return best;
    }
    function rootAction(action){
      const hand=hands[activeIndex],cardsLeft=left;
      if(action==='stand'){if(hand.locked)return null;const next=hands.slice();next[activeIndex]={...hand,done:true};return solve(next,activeIndex+1,counts,cardsLeft);}
      if(action==='split'){
        if(hand.pairValue===null||(hand.pairValue===1&&!profile.resplitAces)||hands.length>=profile.maxSplitHands||cardsLeft<2)return null;
        let ev=0;
        for(let first=0;first<counts.length;first++)if(counts[first]){
          const afterFirst=add(counts,first),pFirst=counts[first]/cardsLeft,leftAfter=cardsLeft-1;
          for(let second=0;second<afterFirst.length;second++)if(afterFirst[second]){
            const afterSecond=add(afterFirst,second),probability=pFirst*(afterFirst[second]/leftAfter);
            const firstRaw=hand.pairValue+cardRaw(first),secondRaw=hand.pairValue+cardRaw(second);
            const aceSplit=hand.pairValue===1,firstAces=(aceSplit?1:0)+cardAce(first),secondAces=(aceSplit?1:0)+cardAce(second);
            const firstPair=cardRaw(first)===hand.pairValue,secondPair=cardRaw(second)===hand.pairValue;
            const firstLocked=aceSplit&&profile.splitAcesOneCard,secondLocked=aceSplit&&profile.splitAcesOneCard;
            const cardsLeftAfterSplit=cardsLeft-2;
            const firstCanResplit=aceSplit&&firstPair&&profile.resplitAces&&hands.length+1<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
            const secondCanResplit=aceSplit&&secondPair&&profile.resplitAces&&hands.length+1<profile.maxSplitHands&&cardsLeftAfterSplit>=2;
            const firstHand={raw:firstRaw,aces:firstAces,count:2,bet:hand.bet,done:firstLocked?!firstCanResplit:total(firstRaw,firstAces)>=21,pairValue:firstPair?hand.pairValue:null,locked:firstLocked,fromSplit:true};
            const secondHand={raw:secondRaw,aces:secondAces,count:2,bet:hand.bet,done:secondLocked?!secondCanResplit:total(secondRaw,secondAces)>=21,pairValue:secondPair?hand.pairValue:null,locked:secondLocked,fromSplit:true};
            const nextHands=hands.slice();nextHands.splice(activeIndex,1,firstHand,secondHand);
            const value=solve(nextHands,activeIndex,afterSecond,cardsLeft-2);
            if(value===null)return null;
            ev+=probability*value;
          }
        }
        return ev;
      }
      if(action==='hit'||action==='double'){
        if(hand.locked||(action==='double'&&!canDouble(hand)))return null;
        if(!cardsLeft)return null;
        let ev=0;
        for(let i=0;i<counts.length;i++)if(counts[i]){
          const probability=counts[i]/cardsLeft,nextCounts=add(counts,i);
          const raw=hand.raw+cardRaw(i),aces=hand.aces+cardAce(i),value=total(raw,aces);
          const nextHands=hands.slice();nextHands[activeIndex]={...hand,raw,aces,count:hand.count+1,bet:action==='double'?hand.bet*2:hand.bet,done:action==='double'||value>=21,pairValue:null};
          const result=solve(nextHands,action==='hit'&&value<21?activeIndex:activeIndex+1,nextCounts,cardsLeft-1);
          if(result===null)return null;
          ev+=probability*result;
        }
        return ev;
      }
      return null;
    }
    const activeHand=hands[activeIndex],acePairNow=activeHand.pairValue===1;
    const canSplitNow=activeHand.pairValue!==null&&(!acePairNow||profile.resplitAces)&&hands.length<profile.maxSplitHands&&left>=2;
    const values={stand:activeHand.locked?null:rootAction('stand'),hit:activeHand.locked?null:rootAction('hit'),double:!activeHand.locked&&canDouble(activeHand)?rootAction('double'):null};
    values.split=canSplitNow?rootAction('split'):null;
    if(overflow||(!activeHand.locked&&(values.stand===null||values.hit===null||(canDouble(activeHand)&&values.double===null)))||(canSplitNow&&values.split===null))return {source:'table-split-cap'};
    if(activeHand.locked&&!canSplitNow)return {source:'table-split-unsupported'};
    let action=activeHand.locked?'split':'stand';
    if(values.hit!==null&&values.hit>values[action]+1e-10)action='hit';
    if(values.double!==null&&values.double>values[action]+1e-10)action='double';
    if(values.split!==null&&(values[action]===null||values.split>values[action]+1e-10))action='split';
    return {action,source:'table-split-composition',values};
  }
  // Exact finite-shoe EV for stand/hit/double. The remaining shoe excludes all exposed cards.
  // Initial pair splits use the bounded shared-table solver below.
  function recommendComposition(cards, dealerRank, remainingCards, profileId='france', fromSplit=false, hiddenCard=null, allowSurrender=false) {
    const profile=getProfile(profileId);
    if (!cards?.length || !dealerRank || !Array.isArray(remainingCards)) return null;
    // Exact split EV supports non-ace pairs and split aces on ENHC S17.
    // Ace branches respect one-card-only and re-split-ace settings.
    const pair=canSplit(cards,profileId);
    const acePair=cards.length===2&&cards.every(c=>c.r==='A');
    const splitEligibleENHC=pair&&profile.noHoleCard&&profile.dealerSoft17==='stand'&&profile.maxSplitHands>=2&&!fromSplit&&cards.length===2;
    const splitEligibleHole=pair&&profile.holeCard&&profile.maxSplitHands>=2&&!fromSplit&&cards.length===2&&!!hiddenCard;
    const splitEligible=splitEligibleENHC||splitEligibleHole;
    const playableSplitAcePair=fromSplit&&acePair&&!profile.splitAcesOneCard&&!profile.resplitAces;
    if(pair&&!splitEligible&&!playableSplitAcePair)return {action:recommend(cards,dealerRank,profileId,fromSplit),source:'basic-pair'};
    if(profile.holeCard){
      const base=recommendHoleCardComposition(cards,dealerRank,remainingCards,hiddenCard,profile,fromSplit,allowSurrender);
      if(!splitEligibleHole||!base||base.source!=='composition')return base;
      const splitResult=recommendHoleCardSplitEV(cards,dealerRank,remainingCards,hiddenCard,profile);
      if(!splitResult||splitResult.ev===null)return {action:base.action,source:splitResult?.cap?'split-cap':'basic-pair'};
      const values={...base.values,split:splitResult.ev};
      const action=splitResult.ev>values[base.action]+1e-10?'split':base.action;
      return {action,source:'split-composition',values};
    }
    // Ten value groups are sufficient: all ten-valued ranks have identical blackjack EV.
    const counts=Array(10).fill(0);
    for(const c of remainingCards){
      const group=c.r==='A'?0:Math.min(9,rankValue(c.r)-1);
      counts[group]++;
    }
    if (counts.reduce((a,b)=>a+b,0)<2) return splitEligible?{action:recommend(cards,dealerRank,profileId,fromSplit),source:'basic-pair'}:null;
    const add=(cs,i)=>{const next=cs.slice();next[i]--;return next;};
    const cardRaw=i=>i===0?1:i===9?10:i+1;
    const cardAce=i=>i===0?1:0;
    const total=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
    const dealerOutcomeMemo=new Map(),playerMemo=new Map();
    function dealerOutcomeDistribution(cs,raw,aces,n){
      const value=total(raw,aces),soft=aces>0&&raw+10<=21;
      const key=cs.join(',')+'|'+value+'|'+(soft?1:0)+'|'+Math.min(n,3);
      if(dealerOutcomeMemo.has(key))return dealerOutcomeMemo.get(key);
      const distribution=new Float64Array(24);
      if(value>21)distribution[1]=1;
      else if(n===2&&value===21)distribution[0]=1;
      else if(value>=17&&!(value===17&&soft&&profile.dealerSoft17==='hit'))distribution[value+2]=1;
      else{
        const left=cs.reduce((a,b)=>a+b,0);
        if(!left)distribution[value+2]=1;
        else for(let i=0;i<cs.length;i++)if(cs[i]){
          const next=dealerOutcomeDistribution(add(cs,i),raw+cardRaw(i),aces+cardAce(i),n+1);
          const probability=cs[i]/left;
          for(let outcome=0;outcome<next.length;outcome++)distribution[outcome]+=probability*next[outcome];
        }
      }
      dealerOutcomeMemo.set(key,distribution);return distribution;
    }
    const dealerUpRaw=dealerRank==='A'?1:rankValue(dealerRank),dealerUpAces=dealerRank==='A'?1:0;
    function dealerStats(cs,raw,aces,n,playerTotal,playerNatural){
      const distribution=dealerOutcomeDistribution(cs,raw,aces,n);
      let ev=0;
      for(let outcome=0;outcome<distribution.length;outcome++)if(distribution[outcome]){
        const natural=outcome===0,bust=outcome===1,dealerTotal=natural?21:bust?22:outcome-2;
        const payoff=playerNatural?(natural?0:profile.blackjackPayout):bust?1:natural?-1:dealerTotal>playerTotal?-1:dealerTotal<playerTotal?1:0;
        ev+=distribution[outcome]*payoff;
      }
      return {ev,insuranceProbability:distribution[0]||0};
    }
    function standStats(cs,raw,aces,playerNatural=false){
      return dealerStats(cs,dealerUpRaw,dealerUpAces,1,total(raw,aces),playerNatural);
    }
    function bestAfterDraw(cs,raw,aces){
      const t=total(raw,aces);
      if(t>21){
        const distribution=dealerOutcomeDistribution(cs,dealerUpRaw,dealerUpAces,1);
        return {ev:-1,insuranceProbability:distribution[0]||0};
      }
      const key=cs.join(',')+'|'+total(raw,aces)+'|'+(aces>0&&raw+10<=21?1:0);
      if(playerMemo.has(key))return playerMemo.get(key);
      let best=standStats(cs,raw,aces),left=cs.reduce((a,b)=>a+b,0),hit=0,hitInsurance=0;
      if(left)for(let i=0;i<cs.length;i++)if(cs[i]){
        const probability=cs[i]/left;
        const next=bestAfterDraw(add(cs,i),raw+cardRaw(i),aces+cardAce(i));
        hit+=probability*next.ev;
        hitInsurance+=probability*next.insuranceProbability;
      }
      if(hit>best.ev)best={ev:hit,insuranceProbability:hitInsurance};
      playerMemo.set(key,best);return best;
    }
    let splitStateLimitReached=false;
    function splitEVForPair(){
      const MAX_STATES=1000000;
      let states=0,overflow=false;
      // Fixed-width open-addressed player memo: two words for the exact
      // shoe composition, one packed completed-hand multiset, and two words
      // for ordered pending-hand descriptors. This avoids per-state strings.
      const playerMemoCapacity=1<<Math.ceil(Math.log2(Math.max(1024,MAX_STATES*2)));
      const playerMemoMask=playerMemoCapacity-1;
      const playerMemoHashes=new Uint32Array(playerMemoCapacity);
      const playerMemoWords=new Uint32Array(playerMemoCapacity*5);
      const playerMemoValues=new Float64Array(playerMemoCapacity);
      const playerMemoInsurance=new Float64Array(playerMemoCapacity);
      function playerMemoHash(a,b,c,d,e){
        let hash=0x9e3779b9;
        hash=Math.imul(hash^a,0x85ebca6b);
        hash=Math.imul(hash^b,0xc2b2ae35);
        hash=Math.imul(hash^c,0x27d4eb2f);
        hash=Math.imul(hash^d,0x165667b1);
        hash=Math.imul(hash^e,0xd3a2646c);
        hash^=hash>>>16;hash=Math.imul(hash,0x7feb352d);
        hash^=hash>>>15;hash=Math.imul(hash,0x846ca68b);
        hash^=hash>>>16;
        return hash>>>0||1;
      }
      function playerMemoFind(a,b,c,d,e,hash){
        let slot=hash&playerMemoMask;
        while(true){
          const stored=playerMemoHashes[slot];
          if(stored===0)return -(slot+1);
          if(stored===hash){
            const offset=slot*5;
            if(playerMemoWords[offset]===a&&playerMemoWords[offset+1]===b&&playerMemoWords[offset+2]===c&&playerMemoWords[offset+3]===d&&playerMemoWords[offset+4]===e)return slot+1;
          }
          slot=(slot+1)&playerMemoMask;
        }
      }
      // Dealer states dominate the split search. Store their fixed-width keys
      // and encoded distribution slots in typed arrays instead of allocating
      // millions of short strings and Map entries.
      const dealerMemoCapacity=1<<Math.ceil(Math.log2(Math.max(1024,MAX_STATES*1.5)));
      const dealerMemoMask=dealerMemoCapacity-1;
      const dealerMemoHashes=new Uint32Array(dealerMemoCapacity);
      const dealerMemoValues=new Uint32Array(dealerMemoCapacity);
      const dealerMemoMeta=new Uint8Array(dealerMemoCapacity);
      // Pack the nine 1..9 counts (6 bits each) and ten-value count (8 bits)
      // into two words. Supported shoes never exceed 32 of a low rank or 128
      // ten-value cards, so this is a lossless representation.
      const dealerMemoCountsLow=new Uint32Array(dealerMemoCapacity);
      const dealerMemoCountsHigh=new Uint32Array(dealerMemoCapacity);
      const dealerMemoBustCounts=new Uint16Array(dealerMemoCapacity);
      // The dealer card count is intentionally absent from the key: every
      // nonterminal state has total <17 (or soft 17 under H17), so a natural
      // blackjack is impossible. Natural detection is handled before memo lookup.
      // Zobrist contributions make dealer-state hashing a small fixed set
      // of typed-array reads/XORs. Full key equality is still checked after a
      // hash match, so collisions cannot merge distinct probability states.
      const dealerZobrist=new Uint32Array(10*512);
      let dealerZobristSeed=0x9e3779b9;
      for(let i=0;i<dealerZobrist.length;i++){
        dealerZobristSeed^=dealerZobristSeed<<13;
        dealerZobristSeed^=dealerZobristSeed>>>17;
        dealerZobristSeed^=dealerZobristSeed<<5;
        dealerZobrist[i]=dealerZobristSeed>>>0;
      }
      function dealerMemoHash(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue){
        let hash=(dealerTotal|(soft?32:0)|(compact?64:0))^Math.imul(canonicalBustCount,0x45d9f3b9);
        for(let i=0;i<10;i++)hash^=dealerZobrist[i*512+(highestSafeValue>=i+1?cs[i]:0)];
        return hash>>>0||1;
      }
      function dealerMemoFind(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue){
        const meta=dealerTotal|(soft?32:0)|(compact?64:0);
        const c0=(highestSafeValue>=1?cs[0]:0)|((highestSafeValue>=2?cs[1]:0)<<6)|((highestSafeValue>=3?cs[2]:0)<<12)|((highestSafeValue>=4?cs[3]:0)<<18)|((highestSafeValue>=5?cs[4]:0)<<24);
        const c1=(highestSafeValue>=6?cs[5]:0)|((highestSafeValue>=7?cs[6]:0)<<6)|((highestSafeValue>=8?cs[7]:0)<<12)|((highestSafeValue>=9?cs[8]:0)<<18)|((highestSafeValue>=10?cs[9]:0)<<24);
        const packedLow=c0>>>0,packedHigh=c1>>>0;
        const hash=dealerMemoHash(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue);
        let slot=hash&dealerMemoMask;
        while(true){
          const storedHash=dealerMemoHashes[slot];
          if(storedHash===0)return -(slot+1);
          if(storedHash===hash&&dealerMemoMeta[slot]===meta&&dealerMemoBustCounts[slot]===canonicalBustCount&&dealerMemoCountsLow[slot]===packedLow&&dealerMemoCountsHigh[slot]===packedHigh)return slot+1;
          slot=(slot+1)&dealerMemoMask;
        }
      }
      function dealerMemoStore(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue,encoded){
        const found=dealerMemoFind(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue);
        if(found>0)return;
        const slot=-found-1;
        const c0=(highestSafeValue>=1?cs[0]:0)|((highestSafeValue>=2?cs[1]:0)<<6)|((highestSafeValue>=3?cs[2]:0)<<12)|((highestSafeValue>=4?cs[3]:0)<<18)|((highestSafeValue>=5?cs[4]:0)<<24);
        const c1=(highestSafeValue>=6?cs[5]:0)|((highestSafeValue>=7?cs[6]:0)<<6)|((highestSafeValue>=8?cs[7]:0)<<12)|((highestSafeValue>=9?cs[8]:0)<<18)|((highestSafeValue>=10?cs[9]:0)<<24);
        const meta=dealerTotal|(soft?32:0)|(compact?64:0);
        dealerMemoHashes[slot]=dealerMemoHash(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue);
        dealerMemoMeta[slot]=meta;
        dealerMemoBustCounts[slot]=canonicalBustCount;
        dealerMemoCountsLow[slot]=c0>>>0;
        dealerMemoCountsHigh[slot]=c1>>>0;
        dealerMemoValues[slot]=encoded+1;
      }
      const compactOutcomeChunks=[],fullOutcomeChunks=[];
      let compactOutcomeCount=0,fullOutcomeCount=0;
      const rankRaw=r=>r==='A'?1:rankValue(r);
      const rankAce=r=>r==='A'?1:0;
      const trackInsurance=dealerRank==='A';
      const resultEV=value=>trackInsurance?value.ev:value;
      const resultInsurance=value=>trackInsurance?value.insuranceProbability:0;
      const makeResult=(ev,insuranceProbability)=>trackInsurance?{ev,insuranceProbability}:ev;
      const dealerRaw=dealerRank==='A'?1:rankValue(dealerRank);
      const dealerAces=dealerRank==='A'?1:0;
      function splitDoubleAllowed(hand){
        if(hand.count!==2||!profile.doubleAfterSplit||hand.locked)return false;
        if(profile.doubleMode==='any-two')return true;
        const soft=hand.aces>0&&hand.raw+10<=21;
        if(soft)return false;
        if(profile.doubleMode==='hard-9-11')return hand.raw>=9&&hand.raw<=11;
        if(profile.doubleMode==='hard-10-11')return hand.raw>=10&&hand.raw<=11;
        return false;
      }
      function jointPayout(hands,dealerTotal,dealerBust,dealerNatural){
        // Settlement is additive: hand order cannot affect the sum of payouts.
        // Avoid allocating and sorting a copy for every dealer outcome.
        let result=0;
        for(let i=0;i<hands.length;i++){
          const hand=hands[i],playerTotal=total(hand.raw,hand.aces);
          if(playerTotal>21||dealerNatural||(!dealerBust&&playerTotal<dealerTotal))result-=hand.bet;
          else if(dealerBust||playerTotal>dealerTotal)result+=hand.bet;
        }
        return result;
      }
      // Build a shoe-independent DAG of dealer draw multisets. Each node is
      // a multiset that still requires a hit; edges either reach another
      // nonterminal multiset or one of the seven terminal outcomes. Evaluating
      // this compact graph against a shoe is exact and avoids per-shoe recursion.
      const dealerGraphNodes=[{counts:new Uint8Array(10),raw:dealerRaw,aces:dealerAces,depth:0,edges:[]}];
      const dealerGraphIndex=new Map([[String.fromCharCode(...dealerGraphNodes[0].counts),0]]);
      let dealerGraphMaxDraws=0;
      for(let nodeIndex=0;nodeIndex<dealerGraphNodes.length;nodeIndex++){
        const node=dealerGraphNodes[nodeIndex];
        for(let i=0;i<10;i++){
          const childCounts=node.counts.slice();childCounts[i]++;
          const childRaw=node.raw+cardRaw(i),childAces=node.aces+cardAce(i);
          const childTotal=total(childRaw,childAces),childSoft=childAces>0&&childRaw+10<=21;
          const draws=node.depth+1,natural=draws===1&&childTotal===21;
          const mustHit=childTotal<17||(childTotal===17&&childSoft&&profile.dealerSoft17==='hit');
          if(childTotal>21||natural||!mustHit){
            const outcome=childTotal>21?1:natural?0:childTotal-15;
            node.edges.push({rank:i,target:-1,outcome});
            if(draws>dealerGraphMaxDraws)dealerGraphMaxDraws=draws;
          }else{
            const key=String.fromCharCode(...childCounts);
            let target=dealerGraphIndex.get(key);
            if(target===undefined){
              target=dealerGraphNodes.length;
              dealerGraphIndex.set(key,target);
              dealerGraphNodes.push({counts:childCounts,raw:childRaw,aces:childAces,depth:draws,edges:[]});
            }
            node.edges.push({rank:i,target,outcome:-1});
          }
        }
      }
      const dealerGraphMemo=new Map();
      const dealerGraphProbScratch=new Float64Array(dealerGraphNodes.length);
      const dealerGraphDistributionScratch=new Float64Array(7);
      function dealerGraphDistribution(cs,cardsLeft){
        if(cardsLeft<dealerGraphMaxDraws)return null;
        const key=String.fromCharCode(...cs),cached=dealerGraphMemo.get(key);
        if(cached)return cached;
        dealerGraphProbScratch.fill(0);dealerGraphDistributionScratch.fill(0);
        dealerGraphProbScratch[0]=1;
        for(let nodeIndex=0;nodeIndex<dealerGraphNodes.length;nodeIndex++){
          const stateProbability=dealerGraphProbScratch[nodeIndex];
          if(!stateProbability)continue;
          const node=dealerGraphNodes[nodeIndex],remaining=cardsLeft-node.depth;
          for(const edge of node.edges){
            const available=cs[edge.rank]-node.counts[edge.rank];
            if(available<=0)continue;
            const probability=stateProbability*available/remaining;
            if(edge.target>=0)dealerGraphProbScratch[edge.target]+=probability;
            else dealerGraphDistributionScratch[edge.outcome]+=probability;
          }
        }
        const distribution=new Float64Array(dealerGraphDistributionScratch);
        if(dealerGraphMemo.size<250000)dealerGraphMemo.set(key,distribution);
        return distribution;
      }
      function dealerOutcomeDistribution(cs,raw,aces,n,cardsLeft,compact=cardsLeft>=6){
        const dealerTotal=total(raw,aces),soft=aces>0&&raw+10<=21;
        // Dealer bust-equivalent values are canonicalized: once a hard hand
        // reaches total T, every remaining card above 21-T is an immediate bust.
        const highestSafeValue=soft?10:21-dealerTotal;
        let canonicalBustCount=0;
        if(highestSafeValue<10)for(let i=highestSafeValue;i<10;i++)canonicalBustCount+=cs[i];
        const memoSlot=dealerMemoFind(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue);
        if(memoSlot>0)return dealerMemoValues[memoSlot-1]-1;
        if(++states>MAX_STATES){overflow=true;splitStateLimitReached=true;return null;}
        const width=compact?7:24,chunks=compact?compactOutcomeChunks:fullOutcomeChunks;
        const slot=compact?compactOutcomeCount++:fullOutcomeCount++;
        const chunkIndex=slot>>>12,offset=(slot&4095)*width;
        if(!chunks[chunkIndex])chunks[chunkIndex]=new Float64Array(4096*width);
        const distribution=chunks[chunkIndex],encoded=slot*2+(compact?1:0);
        if(dealerTotal>21)distribution[offset+1]=1;
        else if(n===2&&dealerTotal===21)distribution[offset]=1;
        else{
          const mustHit=dealerTotal<17||(dealerTotal===17&&soft&&profile.dealerSoft17==='hit');
          if(!mustHit)distribution[offset+(compact?dealerTotal-15:dealerTotal+2)]=1;
          else if(!cardsLeft){
            if(compact&&dealerTotal<17)throw new Error('Compact dealer path exhausted before reaching 17');
            distribution[offset+(compact?dealerTotal-15:dealerTotal+2)]=1;
          }else{
            let immediateBustCount=0;
            for(let i=0;i<cs.length;i++)if(cs[i]){
              const amount=cs[i],drawValue=cardRaw(i),nextRaw=raw+drawValue,nextAces=aces+cardAce(i);
              const nextTotal=total(nextRaw,nextAces),nextSoft=nextAces>0&&nextRaw+10<=21;
              const probability=amount/cardsLeft;
              // Resolve every one-card terminal branch directly in the parent.
              if(nextTotal>21){immediateBustCount+=amount;continue;}
              if(n+1===2&&nextTotal===21){distribution[offset]+=probability;continue;}
              if(nextTotal>=17&&!(nextTotal===17&&nextSoft&&profile.dealerSoft17==='hit')){
                distribution[offset+(compact?nextTotal-15:nextTotal+2)]+=probability;
                continue;
              }
              cs[i]--;
              const next=dealerOutcomeDistribution(cs,nextRaw,nextAces,n+1,cardsLeft-1,compact);
              cs[i]++;
              if(next===null)return null;
              const nextSlot=next>>>1,nextChunk=chunks[nextSlot>>>12],nextOffset=(nextSlot&4095)*width;
              for(let outcome=0;outcome<width;outcome++)distribution[offset+outcome]+=probability*nextChunk[nextOffset+outcome];
            }
            if(immediateBustCount)distribution[offset+1]+=immediateBustCount/cardsLeft;
          }
        }
        dealerMemoStore(dealerTotal,soft,compact,canonicalBustCount,cs,highestSafeValue,encoded);return encoded;
      }
      function dealerJointEV(cs,raw,aces,n,hands,cardsLeft){
        const allBust=hands.every(h=>total(h.raw,h.aces)>21);
        if(allBust){
          // In ENHC the dealer still has only the upcard when player play ends.
          // If every hand has busted, settlement is fixed; insurance still needs
          // the exact natural probability, which is simply the next-card ten share.
          const insuranceProbability=trackInsurance&&cardsLeft?cs[9]/cardsLeft:0;
          return makeResult(-hands.reduce((sum,h)=>sum+h.bet,0),insuranceProbability);
        }
        const formulaDistribution=dealerGraphDistribution(cs,cardsLeft);
        if(formulaDistribution){
          let ev=0;
          for(let outcome=0;outcome<7;outcome++)if(formulaDistribution[outcome]){
            const dealerNatural=outcome===0,dealerBust=outcome===1;
            const dealerTotal=dealerNatural?21:dealerBust?22:outcome+15;
            ev+=formulaDistribution[outcome]*jointPayout(hands,dealerTotal,dealerBust,dealerNatural);
          }
          return makeResult(ev,formulaDistribution[0]);
        }
        const compact=cardsLeft>=6;
        const encoded=dealerOutcomeDistribution(cs,raw,aces,n,cardsLeft,compact);
        if(encoded===null)return null;
        const slot=encoded>>>1,width=compact?7:24,chunks=compact?compactOutcomeChunks:fullOutcomeChunks;
        const distribution=chunks[slot>>>12],offset=(slot&4095)*width;
        let ev=0;
        for(let outcome=0;outcome<width;outcome++)if(distribution[offset+outcome]){
          const dealerNatural=outcome===0,dealerBust=outcome===1;
          const dealerTotal=dealerNatural?21:dealerBust?22:compact?outcome+15:outcome-2;
          ev+=distribution[offset+outcome]*jointPayout(hands,dealerTotal,dealerBust,dealerNatural);
        }
        return makeResult(ev,distribution[offset]||0);
      }
      function solveHands(hands,activeIndex,cs,cardsLeft){
        let index=activeIndex;
        const availableForResplit=cardsLeft;
        while(index<hands.length){
          const hand=hands[index];
          const lockedAceCannotResplit=hand.locked&&(hand.pairValue!==1||!profile.resplitAces||hands.length>=profile.maxSplitHands||availableForResplit<2);
          if(hand.done||total(hand.raw,hand.aces)>=21||lockedAceCannotResplit)index++;
          else break;
        }
        if(index>=hands.length)return dealerJointEV(cs,dealerRaw,dealerAces,1,hands,cardsLeft);
        // Pack the canonical state without allocating strings. Completed
        // hand codes are sorted; pending descriptors remain in play order.
        const c0=(cs[0])|((cs[1])<<6)|((cs[2])<<12)|((cs[3])<<18)|((cs[4])<<24);
        const c1=(cs[5])|((cs[6])<<6)|((cs[7])<<12)|((cs[8])<<18)|((cs[9])<<24);
        const completedCodes=[];
        for(let i=0;i<index;i++)completedCodes.push((Math.min(total(hands[i].raw,hands[i].aces),22)<<2)|hands[i].bet);
        completedCodes.sort((a,b)=>a-b);
        let completedPacked=0;
        for(let i=0;i<completedCodes.length;i++)completedPacked|=completedCodes[i]<<(i*7);
        let pendingLow=0,pendingHigh=0;
        for(let i=index;i<hands.length;i++){
          const h=hands[i],value=Math.min(total(h.raw,h.aces),22),canResplit=hands.length<profile.maxSplitHands&&cardsLeft>=2;
          const lockedCannotResplit=h.locked&&(h.pairValue!==1||!profile.resplitAces||!canResplit);
          const terminal=!!h.done||value>=21||lockedCannotResplit;
          const pair=!terminal&&h.pairValue!==null&&canResplit&&(h.pairValue!==1||profile.resplitAces)?h.pairValue:0;
          const countKey=!terminal&&(splitDoubleAllowed(h)||pair!==0)?Math.min(h.count,3):0;
          const soft=!terminal&&h.aces>0&&h.raw+10<=21?1:0;
          const locked=!terminal&&h.locked?1:0;
          const descriptor=(terminal?1<<15:0)|(value<<10)|(soft<<9)|(countKey<<7)|(h.bet<<5)|(pair<<1)|locked;
          const pendingIndex=i-index;
          if(pendingIndex===0)pendingLow=descriptor;
          else if(pendingIndex===1)pendingLow|=descriptor<<16;
          else if(pendingIndex===2)pendingHigh=descriptor;
          else pendingHigh|=descriptor<<16;
        }
        const key0=c0>>>0,key1=c1>>>0,key2=completedPacked>>>0,key3=pendingLow>>>0,key4=pendingHigh>>>0;
        const keyHash=playerMemoHash(key0,key1,key2,key3,key4);
        const memoSlot=playerMemoFind(key0,key1,key2,key3,key4,keyHash);
        if(memoSlot>0){const memoIndex=memoSlot-1;return trackInsurance?{ev:playerMemoValues[memoIndex],insuranceProbability:playerMemoInsurance[memoIndex]}:playerMemoValues[memoIndex];}
        if(++states>MAX_STATES){overflow=true;splitStateLimitReached=true;return null;}
        const hand=hands[index];
        const left=cardsLeft;
        const aceLocked=!!hand.locked;
        let best=null;
        if(!aceLocked){
          const wasDone=hand.done;
          hand.done=true;
          best=solveHands(hands,index+1,cs,cardsLeft);
          hand.done=wasDone;
          if(best===null)return null;
        }
        if(left&&!aceLocked){
          const canDouble=splitDoubleAllowed(hand);
          // Rigorous action upper bounds: a non-busted hit can win at most
          // the current bet; a double can win at most twice that amount.
          let bustCount=0;
          for(let i=0;i<cs.length;i++)if(cs[i]&&total(hand.raw+cardRaw(i),hand.aces+cardAce(i))>21)bustCount+=cs[i];
          const bustProbability=bustCount/left;
          const otherUpperBound=(profile.maxSplitHands-1)*(profile.doubleAfterSplit?2:1);
          const doubleUpperBound=otherUpperBound+2*hand.bet*(1-2*bustProbability);
          // Evaluate the one-card double first. Its exact value can become a
          // stronger lower bound and safely prune the more expansive hit tree.
          if(canDouble&&doubleUpperBound>resultEV(best)+1e-12){
            let doubleEV=0,doubleInsurance=0;
            const oldRaw=hand.raw,oldAces=hand.aces,oldCount=hand.count,oldBet=hand.bet,oldDone=hand.done,oldPair=hand.pairValue;
            for(let i=0;i<cs.length;i++)if(cs[i]){
              const probability=cs[i]/left,nextRaw=oldRaw+cardRaw(i),nextAces=oldAces+cardAce(i);
              cs[i]--;hand.raw=nextRaw;hand.aces=nextAces;hand.count=oldCount+1;hand.bet=oldBet*2;hand.done=true;hand.pairValue=null;
              const doubleValue=solveHands(hands,index+1,cs,cardsLeft-1);
              cs[i]++;hand.raw=oldRaw;hand.aces=oldAces;hand.count=oldCount;hand.bet=oldBet;hand.done=oldDone;hand.pairValue=oldPair;
              if(doubleValue===null)return null;
              doubleEV+=probability*resultEV(doubleValue);
              doubleInsurance+=probability*resultInsurance(doubleValue);
            }
            if(doubleEV>resultEV(best))best=makeResult(doubleEV,doubleInsurance);
          }
          const hitUpperBound=otherUpperBound+hand.bet*(1-2*bustProbability);
          if(hitUpperBound>resultEV(best)+1e-12){
            let hitEV=0,hitInsurance=0;
            const oldRaw=hand.raw,oldAces=hand.aces,oldCount=hand.count,oldBet=hand.bet,oldDone=hand.done,oldPair=hand.pairValue;
            for(let i=0;i<cs.length;i++)if(cs[i]){
              const probability=cs[i]/left,nextRaw=oldRaw+cardRaw(i),nextAces=oldAces+cardAce(i),nextTotal=total(nextRaw,nextAces);
              cs[i]--;hand.raw=nextRaw;hand.aces=nextAces;hand.count=oldCount+1;hand.bet=oldBet;hand.done=nextTotal>=21;hand.pairValue=null;
              const hitValue=solveHands(hands,hand.done?index+1:index,cs,cardsLeft-1);
              cs[i]++;hand.raw=oldRaw;hand.aces=oldAces;hand.count=oldCount;hand.bet=oldBet;hand.done=oldDone;hand.pairValue=oldPair;
              if(hitValue===null)return null;
              hitEV+=probability*resultEV(hitValue);
              hitInsurance+=probability*resultInsurance(hitValue);
            }
            if(hitEV>resultEV(best))best=makeResult(hitEV,hitInsurance);
          }
        }
        // Re-split non-ace pairs and, when enabled, aces. Both new hands
        // receive one card from the shared shoe before either hand is played.
        const acePairNow=hand.count===2&&hand.pairValue===1;
        const canResplit=hand.count===2&&hand.pairValue!==null&&(!acePairNow||profile.resplitAces)&&hands.length<profile.maxSplitHands;
        if(canResplit&&left>=2){
          let resplitEV=0,resplitInsurance=0;
          const originalHand=hand,firstHand={},secondHand={};
          for(let first=0;first<cs.length;first++)if(cs[first]){
            const pFirst=cs[first]/left,leftAfterFirst=left-1;
            cs[first]--;
            for(let second=0;second<cs.length;second++)if(cs[second]){
              const probability=pFirst*(cs[second]/leftAfterFirst);
              const firstValue=cardRaw(first),secondValue=cardRaw(second);
              const aceSplit=hand.pairValue===1;
              const firstRaw=hand.pairValue+firstValue,secondRaw=hand.pairValue+secondValue;
              const firstAces=(aceSplit?1:0)+cardAce(first),secondAces=(aceSplit?1:0)+cardAce(second);
              const firstTotal=total(firstRaw,firstAces),secondTotal=total(secondRaw,secondAces);
              const firstPair=firstValue===hand.pairValue,secondPair=secondValue===hand.pairValue;
              const lockFirst=aceSplit&&profile.splitAcesOneCard,lockSecond=aceSplit&&profile.splitAcesOneCard;
              const firstCanResplit=aceSplit&&firstPair&&profile.resplitAces&&hands.length+1<profile.maxSplitHands;
              const secondCanResplit=aceSplit&&secondPair&&profile.resplitAces&&hands.length+1<profile.maxSplitHands;
              Object.assign(firstHand,{raw:firstRaw,aces:firstAces,count:2,bet:hand.bet,done:lockFirst?!firstCanResplit:firstTotal>=21,locked:lockFirst,pairValue:firstPair?hand.pairValue:null});
              Object.assign(secondHand,{raw:secondRaw,aces:secondAces,count:2,bet:hand.bet,done:lockSecond?!secondCanResplit:secondTotal>=21,locked:lockSecond,pairValue:secondPair?hand.pairValue:null});
              cs[second]--;
              hands.splice(index,1,firstHand,secondHand);
              const value=solveHands(hands,index,cs,left-2);
              hands.splice(index,2,originalHand);
              cs[second]++;
              if(value===null){cs[first]++;return null;}
              resplitEV+=probability*resultEV(value);
              resplitInsurance+=probability*resultInsurance(value);
            }
            cs[first]++;
          }
          const resplitResult=makeResult(resplitEV,resplitInsurance);
          best=best===null||resplitEV>resultEV(best)?resplitResult:best;
        }
        const storedSlot=playerMemoFind(key0,key1,key2,key3,key4,keyHash);
        const slot=storedSlot>0?storedSlot-1:-storedSlot-1,offset=slot*5;
        playerMemoHashes[slot]=keyHash;
        playerMemoWords[offset]=key0;playerMemoWords[offset+1]=key1;playerMemoWords[offset+2]=key2;playerMemoWords[offset+3]=key3;playerMemoWords[offset+4]=key4;
        if(trackInsurance){playerMemoValues[slot]=best.ev;playerMemoInsurance[slot]=best.insuranceProbability;}else playerMemoValues[slot]=best;
        return best;
      }
      const left=counts.reduce((a,b)=>a+b,0);
      if(left<2)return null;
      let splitEV=0,splitInsurance=0;
      for(let first=0;first<counts.length;first++)if(counts[first]){
        const firstProbability=counts[first]/left,afterFirst=add(counts,first),leftAfterFirst=left-1;
        const firstRaw=rankRaw(cards[0].r)+cardRaw(first),firstAces=rankAce(cards[0].r)+cardAce(first);
        for(let second=0;second<afterFirst.length;second++)if(afterFirst[second]){
          const probability=firstProbability*(afterFirst[second]/leftAfterFirst),afterSecond=add(afterFirst,second);
          const secondRaw=rankRaw(cards[1].r)+cardRaw(second),secondAces=rankAce(cards[1].r)+cardAce(second);
          const firstTotal=total(firstRaw,firstAces),secondTotal=total(secondRaw,secondAces);
          const firstPair=cardRaw(first)===rankRaw(cards[0].r),secondPair=cardRaw(second)===rankRaw(cards[1].r);
          const firstAceCanResplit=acePair&&firstPair&&profile.resplitAces&&profile.maxSplitHands>2;
          const secondAceCanResplit=acePair&&secondPair&&profile.resplitAces&&profile.maxSplitHands>2;
          const lockFirst=acePair&&profile.splitAcesOneCard,lockSecond=acePair&&profile.splitAcesOneCard;
          const hands=[
            {raw:firstRaw,aces:firstAces,count:2,bet:1,done:lockFirst?!firstAceCanResplit:firstTotal>=21,locked:lockFirst,pairValue:firstPair?rankRaw(cards[0].r):null},
            {raw:secondRaw,aces:secondAces,count:2,bet:1,done:lockSecond?!secondAceCanResplit:secondTotal>=21,locked:lockSecond,pairValue:secondPair?rankRaw(cards[1].r):null}
          ];
          const value=solveHands(hands,0,afterSecond,left-2);
          if(value===null)return null;
          splitEV+=probability*resultEV(value);
          splitInsurance+=probability*resultInsurance(value);
        }
      }
      return overflow?null:{ev:splitEV,insuranceProbability:splitInsurance};
    }
    let raw=0,aces=0;
    for(const c of cards){raw+=c.r==='A'?1:rankValue(c.r);if(c.r==='A')aces++;}
    const playerNatural=!fromSplit&&cards.length===2&&total(raw,aces)===21;
    if(playerNatural){
      const natural=standStats(counts,raw,aces,true);
      return {action:'stand',source:'composition',values:{stand:natural.ev,hit:null,double:null},...(dealerRank==='A'?{insuranceProbability:natural.insuranceProbability}: {})};
    }
    const standResult=standStats(counts,raw,aces),stand=standResult.ev;
    const doubleAllowed=doubleRuleAllows(cards,profile.id,fromSplit);
    let hit=0,hitInsurance=0,double=doubleAllowed?0:null,doubleInsurance=0,left=counts.reduce((a,b)=>a+b,0);
    for(let i=0;i<counts.length;i++)if(counts[i]){
      const p=counts[i]/left,cs=add(counts,i),r=raw+cardRaw(i),a=aces+cardAce(i),t=total(r,a);
      const next=t>21?{ev:-1,insuranceProbability:(dealerOutcomeDistribution(cs,dealerUpRaw,dealerUpAces,1)[0]||0)}:bestAfterDraw(cs,r,a);
      hit+=p*next.ev;
      hitInsurance+=p*next.insuranceProbability;
      if(doubleAllowed){
        const doubleResult=t>21?null:standStats(cs,r,a);
        double+=p*(t>21?-2:2*doubleResult.ev);
        doubleInsurance+=p*(doubleResult?doubleResult.insuranceProbability:(dealerOutcomeDistribution(cs,dealerUpRaw,dealerUpAces,1)[0]||0));
      }
    }
    const surrender=profile.surrender&&allowSurrender&&!fromSplit&&cards.length===2&&!canSplit(cards,profile.id)?-0.5:null;
    const surrenderInsurance=dealerOutcomeDistribution(counts,dealerUpRaw,dealerUpAces,1)[0]||0;
    const values={stand,hit,double};if(surrender!==null)values.surrender=surrender;
    let action='stand',chosenResult=standResult;
    if(hit>values[action]+1e-10){action='hit';chosenResult={ev:hit,insuranceProbability:hitInsurance};}
    if(cards.length===2&&doubleAllowed&&double>values[action]+1e-10){action='double';chosenResult={ev:double,insuranceProbability:doubleInsurance};}
    if(surrender!==null&&surrender>values[action]+1e-10){action='surrender';chosenResult={ev:surrender,insuranceProbability:surrenderInsurance};}
    if(splitEligible){
      const split=splitEVForPair();
      if(split===null)return {action:recommend(cards,dealerRank,profileId,fromSplit),source:splitStateLimitReached?'split-cap':'basic-pair'};
      values.split=split.ev;
      if(split.ev>values[action]+1e-10){action='split';chosenResult=split;}
      return {action,source:'split-composition',values,...(dealerRank==='A'?{insuranceProbability:chosenResult.insuranceProbability}: {})};
    }
    return {action,source:'composition',values,...(dealerRank==='A'?{insuranceProbability:chosenResult.insuranceProbability}: {})};
  }
  return {SUITS,RANKS,PROFILES,getProfile,canResplitAces,setBlackjackPayout,setDoubleAfterSplit,setMaxSplitHands,setResplitAces,setDoubleMode,canDouble,setSplitAcesOneCard,setSurrender,canSplit,hiLo,value,total,isSoft,isNatural,rankValue,shuffle,createShoe,recommend,recommendComposition,recommendTableComposition,recommendHoleCardTableComposition,dealerShouldHit,insuranceEV,nextActiveIndex,settle};
})(); 
if(typeof module!=='undefined'&&module.exports) module.exports=engine;
if(typeof window!=='undefined') window.BJEngine=engine;
