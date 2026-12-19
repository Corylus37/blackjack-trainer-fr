const assert=require('node:assert/strict');
const E=require('../engine.js');
const c=(...r)=>r.map((x,i)=>({r:x,s:i%2?'♥':'♠'}));
assert.equal(E.total(c('A','9')),20);
assert.equal(E.total(c('A','9','5')),15);
assert.equal(E.total(c('A','A','9')),21);
assert.equal(E.isSoft(c('A','6')),true);
assert.equal(E.isSoft(c('A','6','10')),false);
assert.equal(E.isSoft(c('A','A','9')),true);
assert.equal(E.hiLo('2'),1); assert.equal(E.hiLo('7'),0); assert.equal(E.hiLo('A'),-1);
const insuranceBasic=E.insuranceEV(c('10','J','2','3'));
assert.equal(insuranceBasic.probability,0.5,'Insurance probability counts all ten-valued ranks');
assert.equal(insuranceBasic.evPerInsuranceUnit,0.5,'Insurance EV uses the 2:1 net payout (win +2, lose -1)');
assert.equal(insuranceBasic.evPerInitialBet,0.25,'Insurance stake is half the original wager');
const insuranceHole=E.insuranceEV(c('2','3','4'),{r:'10',s:'♦'});
assert.equal(insuranceHole.probability,0.25,'A hidden dealer hole card must be included among unseen cards');
assert.equal(insuranceHole.evPerInitialBet,-0.125);
assert.equal(E.insuranceEV([]),null,'Insurance EV is unavailable when no unseen cards remain');
assert.equal(E.insuranceEV([{r:'joker',s:'♠'}]),null,'Insurance EV rejects invalid card ranks');
assert.equal(E.rankValue('A'),11); assert.equal(E.rankValue('K'),10); assert.equal(E.rankValue('8'),8);
assert.equal(E.recommend(c('10','6'),'10'),'hit');
assert.equal(E.recommend(c('10','6'),'6'),'stand');
assert.equal(E.recommend(c('A','7'),'6'),'double');
assert.equal(E.recommend(c('A','8'),'6'),'stand','Soft 19 stands in S17');
assert.equal(E.recommend(c('6','5'),'A'),'hit','Hard 11 hits against an ace in S17');
assert.equal(E.recommend(c('A','7'),'9'),'hit');
assert.equal(E.recommend(c('8','8'),'A','usS17'),'split');
assert.equal(E.recommend(c('10','10'),'6'),'stand');
assert.equal(E.recommend(c('5','5'),'6'),'double');

assert.equal(E.recommend(c('A','8'),'9'),'stand');
assert.equal(E.recommend(c('2','2'),'7'),'split');
assert.equal(E.recommend(c('9','9'),'7'),'stand');
assert.equal(E.recommend(c('9','9'),'6'),'split');
assert.equal(E.recommend(c('10','6'),'10'),'hit');
assert.equal(E.recommend(c('10','2'),'4'),'stand');
assert.equal(E.recommend(c('10','2'),'3'),'hit');
assert.equal(E.recommend(c('A','7'),'2'),'stand');
assert.equal(E.recommend(c('A','7'),'9'),'hit');
assert.equal(E.recommend(c('A','A'),'9'),'split');
const finite=E.recommendComposition(c('10','6'),'10',c('2','3','4','5','6','7','8','9','10','J','Q','K','A','10','10','10','10','10','10','10','10','10','10','10','10'));
assert.ok(finite&&['hit','stand','double'].includes(finite.action));
const fullShoe=E.createShoe(()=>0.5).filter(x=>!x.cut);
const fullShoeAdvice=E.recommendComposition(c('10','6'),'10',fullShoe);
for(const decks of [1,2,4,6,8]){
  const configured=E.createShoe(()=>0.5,decks);
  assert.equal(configured.filter(x=>!x.cut).length,52*decks-5,'Shoe must contain selected decks minus five burned cards');
  assert.equal(configured.filter(x=>x.cut).length,1,'Each shoe must contain exactly one cut card');
}
assert.throws(()=>E.createShoe(Math.random,0),RangeError);
for(const unsupported of [3,5,7,9]) assert.throws(()=>E.createShoe(Math.random,unsupported),RangeError,`Unsupported deck count ${unsupported} must be rejected by the engine`);
assert.ok(fullShoeAdvice&&['hit','stand','double'].includes(fullShoeAdvice.action),'Full six-deck composition must be evaluated');
assert.equal(E.recommendComposition(c('8','8'),'6',c('2','3','4','5','6','7','8','9','10','A')).source,'basic-pair');
assert.equal(E.recommendComposition(c('10','J'),'6',c('2','3','4','5','6','7','8','9','10','A'),'france').source,'basic-pair','France-inspired same-value tens are a pair for the split rules');
assert.equal(E.recommendComposition(c('10','J'),'6',c('2','3','4','5','6','7','8','9','10','A'),'usS17',false,{r:'2',s:'♦'}).source,'composition','US same-rank split rules must not treat ten and jack as a pair');
assert.equal(E.recommendComposition(c('8','8'),'6',c('2','3','4','5','6','7','8','9','10','A'),'usS17',false,{r:'2',s:'♦'}).source,'basic-pair','US same-rank pairs must retain the split-chart recommendation');
assert.equal(E.dealerShouldHit(c('A','6')),false);
assert.equal(E.dealerShouldHit(c('10','7')),false);
assert.equal(E.nextActiveIndex([{done:false},{done:true}],1),0);
assert.equal(E.nextActiveIndex([{done:true},{done:false}],0),1);
assert.equal(E.nextActiveIndex([{done:true},{done:true}],0),-1);
assert.equal(E.settle({cards:c('A','K'),fromSplit:false},c('10','7')),'blackjack');
assert.equal(E.settle({cards:c('A','K'),fromSplit:true},c('10','7')),'win');
assert.equal(E.settle({cards:c('10','8'),fromSplit:false},c('10','8')),'push');
assert.equal(E.settle({cards:c('10','8','2'),fromSplit:false},c('10','7')),'win');
const shoe=E.createShoe(()=>0.5); assert.equal(shoe.filter(x=>!x.cut).length,307); assert.equal(shoe.filter(x=>x.cut).length,1);
const cutIndex=shoe.findIndex(x=>x.cut); assert.ok(cutIndex>=52&&cutIndex<=78);
console.log('Blackjack engine: all assertions passed.');

assert.equal(E.getProfile('france').noHoleCard,true);
assert.equal(E.recommend(c('8','8'),'10','france'),'hit','ENHC: 8s hit against a ten');
assert.equal(E.recommend(c('8','8'),'A','france'),'hit','ENHC: 8s hit against an ace');
assert.equal(E.recommend(c('A','A'),'A','france'),'hit','ENHC: aces hit against an ace');
assert.equal(E.recommend(c('6','5'),'10','france'),'hit','ENHC: hard 11 hits against a ten');
assert.equal(E.recommend(c('A','8'),'6','usS17'),'stand');
assert.equal(E.recommend(c('6','5'),'A','usS17'),'hit');
assert.equal(E.recommend(c('6','5'),'A','usH17'),'double');
assert.equal(E.recommend(c('A','7'),'2','usH17'),'double');
assert.equal(E.recommend(c('A','8'),'6','usH17'),'double');
assert.equal(E.dealerShouldHit(c('A','6'),'usS17'),false);
assert.equal(E.dealerShouldHit(c('A','6'),'usH17'),true);
assert.equal(E.recommendComposition(c('10','6'),'10',c('2','3','4','5','6','7','8','9','10','J','Q','K','A'),'usS17').source,'profile-chart-only','US composition EV requires the hidden card to be included explicitly');
const usComposition=E.recommendComposition(c('10','6'),'10',c('2','3','4','5','6','7','8','9','10','J','Q','K'), 'usS17',false,{r:'5',s:'♦'});
assert.equal(usComposition.source,'composition','US finite-shoe EV is available when the hidden card is supplied as unseen');
for(const value of Object.values(usComposition.values))assert.ok(Number.isFinite(value),'US EV values must be finite');

assert.equal(E.canSplit(c('10','J'),'france'),true,'French profile allows equal-value split');
assert.equal(E.canSplit(c('10','J'),'usS17'),false,'US profile requires same rank');
assert.equal(E.getProfile('usS17').resplitAces,false,'US simulator profile does not claim ace resplitting');

const deterministic=E.recommendComposition(c('10','9'),'6',c('10','10'),'france');
assert.equal(deterministic.action,'stand','Deterministic finite-shoe EV should choose stand');
assert.equal(deterministic.values.stand,1,'Dealer must bust with the only two remaining ten-value cards');
assert.equal(deterministic.values.hit,-1,'Hitting draws a ten and busts');
assert.equal(deterministic.values.double,-2,'Doubling draws a ten and loses two units');

// Natural blackjack must push against dealer natural and retain the 3:2 payout otherwise.
const naturalPush=E.recommendComposition(c('A','K'),'10',c('A','A'),'france');
assert.equal(naturalPush.action,'stand');
assert.equal(naturalPush.values.stand,0,'Player natural pushes when dealer also has a natural');
const naturalWin=E.recommendComposition(c('A','K'),'6',c('10','10','10'),'france');
assert.equal(naturalWin.values.stand,1.5,'Player natural receives 3:2 when dealer busts');

// A two-card 21 made after splitting is not a natural blackjack and must not receive 3:2.
const splitTwentyOne=E.recommendComposition(c('A','10'),'6',c('10','10'),'france',true);
assert.equal(splitTwentyOne.values.stand,1,'A 21 after splitting wins one unit, not the natural 3:2 payout');
assert.notEqual(splitTwentyOne.values.stand,1.5,'A split 21 must never receive the natural blackjack premium');
const naturalTwentyOne=E.recommendComposition(c('A','10'),'6',c('10','10'),'france',false);
assert.equal(naturalTwentyOne.values.stand,1.5,'An unsplit natural blackjack retains its 3:2 payout');
