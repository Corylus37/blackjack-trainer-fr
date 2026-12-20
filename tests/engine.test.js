const assert=require('node:assert/strict');
const E=require('../engine.js');
const c=(...r)=>r.map((x,i)=>({r:x,s:i%2?'♥':'♠'}));
assert.equal(E.total(c('A','9')),20);
assert.equal(E.total(c('A','9','5')),15);
assert.equal(E.total(c('A','A','9')),21);
assert.equal(E.isSoft(c('A','6')),true);
assert.equal(E.isSoft(c('A','6','10')),false);
assert.equal(E.isSoft(c('A','A','9')),true);
for(const rank of ['2','3','4','5','6'])assert.equal(E.hiLo(rank),1,'Hi-Lo low cards 2–6 count +1');
for(const rank of ['7','8','9'])assert.equal(E.hiLo(rank),0,'Hi-Lo neutral cards 7–9 count 0');
for(const rank of ['10','J','Q','K','A'])assert.equal(E.hiLo(rank),-1,'Hi-Lo high cards 10–A count -1');
const oneDeck=['2','3','4','5','6','7','8','9','10','J','Q','K','A'].flatMap(rank=>Array(4).fill(rank));
assert.equal(oneDeck.reduce((sum,rank)=>sum+E.hiLo(rank),0),0,'A complete 52-card deck has a zero Hi-Lo count');
assert.equal(E.getProfile('france').blackjackPayout,1.5,'The default blackjack payout is 3:2');
E.setBlackjackPayout(1.2);
assert.equal(E.getProfile('usS17').blackjackPayout,1.2,'The payout is independent from the selected rules profile');
const sixFiveNatural=E.recommendComposition(c('A','K'),'6',c('2','3','4','5','6','7','8','9','10','J','Q','K','A'),'france');
assert.ok(Math.abs(sixFiveNatural.values.stand-1.2)<1e-10,'ENHC natural EV must use the selected 6:5 payout');
const sixFiveUSNatural=E.recommendComposition(c('A','K'),'6',c('2','3','4','5','6','7','8','9','10','J','Q','K'),'usS17',false,{r:'2',s:'♦'});
assert.ok(Math.abs(sixFiveUSNatural.values.stand-1.2)<1e-10,'US hole-card natural EV must use the selected 6:5 payout');
E.setBlackjackPayout(1.5);
assert.throws(()=>E.setBlackjackPayout(1.25),RangeError,'Unsupported blackjack payouts must be rejected');
assert.equal(E.getProfile('france').doubleAfterSplit,true,'DAS is enabled by default');
E.setDoubleAfterSplit(false);
assert.equal(E.getProfile('usH17').doubleAfterSplit,false,'DAS is independent from the selected profile');
const noDAS=E.recommendComposition(c('5','6'),'6',c('2','3','4','5','6','7','8','9','10','J','Q','K'),'france',true);
assert.equal(noDAS.values.double,null,'A split hand cannot double when DAS is disabled');
assert.notEqual(noDAS.action,'double','The recommendation cannot choose a forbidden post-split double');
E.setDoubleAfterSplit(true);
assert.throws(()=>E.setDoubleAfterSplit('false'),TypeError,'DAS setting must be boolean');
assert.equal(E.getProfile('france').maxSplitHands,4,'Four split hands is the default maximum');
assert.equal(E.setMaxSplitHands(2),2,'Maximum split hands is independently configurable');
assert.equal(E.getProfile('usS17').maxSplitHands,2,'Maximum split hands is independent from the selected profile');
E.setMaxSplitHands(4);
assert.throws(()=>E.setMaxSplitHands(5),RangeError,'Unsupported split-hand limits must be rejected');
assert.equal(E.getProfile('france').resplitAces,false,'Resplitting aces is disabled by default');
assert.equal(E.setResplitAces(true),true,'Resplitting aces is independently configurable');
assert.equal(E.getProfile('usH17').resplitAces,true,'Resplitting aces is independent from the selected profile');
E.setResplitAces(false);
assert.throws(()=>E.setResplitAces('true'),TypeError,'Resplitting aces must be a boolean setting');
E.setMaxSplitHands(2);E.setResplitAces(true);
assert.equal(E.canResplitAces(c('A','A'),1,'france',2),true,'A split-ace pair may be resplit when a hand slot and two cards remain');
assert.equal(E.canResplitAces(c('A','A'),2,'france',2),false,'A split-ace pair cannot be resplit at the hand limit');
E.setMaxSplitHands(3);
assert.equal(E.canResplitAces(c('A','A'),2,'france',2),true,'A split-ace pair may use the final available hand slot');
assert.equal(E.canResplitAces(c('A','A'),2,'france',1),false,'A split-ace pair cannot be resplit without two drawable cards');
assert.equal(E.canResplitAces(c('8','8'),1,'france',2),false,'Only a pair of aces qualifies for ace resplitting');
assert.equal(E.canResplitAces(c('A'),1,'france',2),false,'An incomplete hand cannot be resplit');
E.setMaxSplitHands(4);E.setResplitAces(false);
assert.equal(E.canResplitAces(c('A','A'),1,'france',2),false,'The ace-resplit switch must be respected');
assert.equal(E.getProfile('france').doubleMode,'any-two','Any two first cards is the default double rule');
assert.equal(E.setDoubleMode('hard-9-11'),'hard-9-11','The hard 9-11 double rule is configurable');
assert.equal(E.canDouble(c('5','4'),'france'),true,'Hard 9 may double under the 9-11 rule');
assert.equal(E.canDouble(c('A','7'),'france'),false,'Soft 18 cannot double under the hard-total rule');
assert.equal(E.canDouble(c('A','8'),'france'),false,'Soft 19 cannot double under the hard-total rule');
assert.equal(E.recommend(c('5','4'),'6','france'),'double','The chart may recommend a legal hard-9 double');
assert.equal(E.setDoubleMode('hard-10-11'),'hard-10-11','The hard 10-11 double rule is configurable');
assert.equal(E.recommend(c('5','4'),'6','france'),'hit','An unavailable hard-9 double falls back to hit');
assert.equal(E.recommend(c('5','5'),'6','france'),'double','Hard 10 remains eligible under the 10-11 rule');
assert.equal(E.canDouble(c('5','5'),'france',true),true,'DAS remains enabled for eligible split hands');
E.setDoubleAfterSplit(false);
assert.equal(E.canDouble(c('5','5'),'france',true),false,'The double rule still respects DAS');
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');
assert.throws(()=>E.setDoubleMode('any'),RangeError,'Unsupported double modes must be rejected');
assert.equal(E.getProfile('france').splitAcesOneCard,true,'Split aces receive one card by default');
assert.equal(E.setSplitAcesOneCard(false),false,'The split-ace draw restriction is independently configurable');
assert.equal(E.getProfile('usS17').splitAcesOneCard,false,'The split-ace rule is independent from the selected profile');
E.setSplitAcesOneCard(true);
assert.throws(()=>E.setSplitAcesOneCard('true'),TypeError,'The split-ace one-card rule must be boolean');
assert.equal(E.getProfile('france').surrender,false,'Late surrender is disabled by default');
assert.equal(E.setSurrender(true),true,'Late surrender is independently configurable');
assert.equal(E.getProfile('usS17').surrender,true,'The surrender setting is independent from the selected profile');
E.setSurrender(false);
assert.throws(()=>E.setSurrender('true'),TypeError,'Late surrender must be a boolean setting');
const physicalDeck=E.SUITS.flatMap(s=>E.RANKS.map(r=>({r,s})));
const surrenderHand=[{r:'10',s:'♣'},{r:'6',s:'♦'}],surrenderUp={r:'10',s:'♥'},surrenderHole={r:'6',s:'♠'};
const surrenderKnown=[...surrenderHand,surrenderUp,surrenderHole];
const surrenderRemaining=physicalDeck.filter(card=>!surrenderKnown.some(known=>known.r===card.r&&known.s===card.s));
E.setSurrender(true);
const surrenderAdvice=E.recommendComposition(surrenderHand,'10',surrenderRemaining,'usS17',false,surrenderHole,true);
assert.equal(surrenderAdvice.values.surrender,-0.5,'Late surrender EV is exactly -0.5 initial bets');
assert.equal(surrenderAdvice.action,'surrender','Hard 16 against a dealer 10 should choose late surrender when its EV is best');
const noSurrenderAdvice=E.recommendComposition(surrenderHand,'10',surrenderRemaining,'usS17',false,surrenderHole,false);
assert.equal(noSurrenderAdvice.values.surrender,undefined,'Surrender EV is omitted when the action is unavailable');
E.setSurrender(false);
E.setDoubleAfterSplit(false);
const holeCardSplitAdvice=E.recommendComposition(c('6','5'),'A',c('2','3','4','5','6','7','8','9','10','J','Q','K'),'usH17',true,null);
assert.equal(holeCardSplitAdvice.action,'hit','The hole-card chart fallback must respect DAS when no hidden card is supplied');
E.setDoubleAfterSplit(true);
const insuranceBasic=E.insuranceEV(c('10','J','2','3'));
assert.equal(insuranceBasic.probability,0.5,'Insurance probability counts all ten-valued ranks');
assert.equal(insuranceBasic.evPerInsuranceUnit,0.5,'Insurance EV uses the 2:1 net payout (win +2, lose -1)');
assert.equal(insuranceBasic.evPerInitialBet,0.25,'Insurance stake is half the original wager');
const insuranceHole=E.insuranceEV(c('2','3','4'),{r:'10',s:'♦'});
assert.equal(insuranceHole.probability,0.25,'A hidden dealer hole card must be included among unseen cards');
assert.equal(insuranceHole.evPerInitialBet,-0.125);
assert.equal(E.insuranceEV([]),null,'Insurance EV is unavailable when no unseen cards remain');
assert.equal(E.insuranceEV([{r:'joker',s:'♠'}]),null,'Insurance EV rejects invalid card ranks');
const enhcInsuranceStand=E.recommendComposition(c('10','2'),'A',c('2','10'),'france');
assert.equal(enhcInsuranceStand.action,'stand','The main-hand EV policy stands on 12 in this finite ENHC shoe');
assert.equal(enhcInsuranceStand.insuranceProbability,0.5,'ENHC insurance probability is evaluated after the recommended stand');
const enhcInsuranceHit=E.recommendComposition(c('3','5'),'A',c('2','10'),'france');
assert.equal(enhcInsuranceHit.action,'hit','The main-hand EV policy draws on 8 in this finite ENHC shoe');
assert.equal(enhcInsuranceHit.insuranceProbability,0,'The recommended hit consumes the ten-valued card or leaves only a non-ten card for the dealer');
const enhcInsuranceNatural=E.recommendComposition(c('A','K'),'A',c('2','10'),'france');
assert.equal(enhcInsuranceNatural.insuranceProbability,0.5,'A player natural does not change the dealer natural probability before ENHC dealer draw');
const impossibleAcePeek=E.recommendComposition(c('10','6'),'A',c('2','3','4','5','6','7','8','9','10','J','Q','K'),'usS17',false,{r:'10',s:'♦'});
assert.equal(impossibleAcePeek,null,'A successful ace peek cannot coexist with an actual ten-valued hidden card');
const impossibleTenPeek=E.recommendComposition(c('10','6'),'10',c('2','3','4','5','6','7','8','9','10','J','Q','K'),'usS17',false,{r:'A',s:'♦'});
assert.equal(impossibleTenPeek,null,'A successful ten peek cannot coexist with an actual hidden ace');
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
// Doubling is only available on the original two-card decision, never
// after a hit has added a third or subsequent card.
assert.equal(E.canDouble(c('2','3','4'),'france'),false,'The public double predicate rejects three-card hands');
assert.equal(E.canDouble(c('2','3'),'france'),true,'The public double predicate accepts eligible two-card hands');
const threeCardDoubleENHC=E.recommendComposition(c('2','3','4'),'6',c('5','6','7','8','9','10','A'),'france');
assert.equal(threeCardDoubleENHC.values.double,null,'ENHC must not offer a double after the player has drawn a third card');
const threeCardDoubleUS=E.recommendComposition(c('2','3','4'),'6',c('5','6','7','8','9','10','A'),'usS17',false,{r:'2',s:'♦'});
assert.equal(threeCardDoubleUS.values.double,null,'Hole-card/peek profiles must not offer a double after the player has drawn a third card');
const finite=E.recommendComposition(c('10','6'),'10',c('2','3','4','5','6','7','8','9','10','J','Q','K','A','10','10','10','10','10','10','10','10','10','10','10','10'));
assert.ok(finite&&['hit','stand','double'].includes(finite.action));
const fullShoe=E.createShoe(()=>0.5).filter(x=>!x.cut);
const fullShoeStart=Date.now();
const fullShoeAdvice=E.recommendComposition(c('10','6'),'10',fullShoe);
const fullShoeElapsed=Date.now()-fullShoeStart;
console.log('Full six-deck ENHC composition bounded runtime:',fullShoeElapsed+'ms; result:',fullShoeAdvice?.source||fullShoeAdvice?.action);
assert.ok(fullShoeElapsed<3000,'Full-shoe ENHC composition must remain responsive');
for(const decks of [1,2,4,6,8]){
  const configured=E.createShoe(()=>0.5,decks);
  assert.equal(configured.filter(x=>!x.cut).length,52*decks-5,'Shoe must contain selected decks minus five burned cards');
  assert.equal(configured.filter(x=>x.cut).length,1,'Each shoe must contain exactly one cut card');
}
assert.throws(()=>E.createShoe(Math.random,0),RangeError);
for(const unsupported of [3,5,7,9]) assert.throws(()=>E.createShoe(Math.random,unsupported),RangeError,`Unsupported deck count ${unsupported} must be rejected by the engine`);
assert.ok(fullShoeAdvice&&['hit','stand','double'].includes(fullShoeAdvice.action),'Full six-deck composition must be evaluated');
const fullHoleShoe=E.createShoe(()=>0.5).filter(card=>!card.cut);
for(const rank of ['10','6','10','5']){
  const index=fullHoleShoe.findIndex(card=>card.r===rank);
  assert.notEqual(index,-1,'Full-shoe hole-card scenario must contain the known '+rank+' card');
  fullHoleShoe.splice(index,1);
}
const fullHoleStart=Date.now();
const fullHoleAdvice=E.recommendComposition(c('10','6'),'10',fullHoleShoe,'usS17',false,{r:'5',s:'♠'});
const fullHoleElapsed=Date.now()-fullHoleStart;
console.log('Full six-deck US hole-card composition bounded runtime:',fullHoleElapsed+'ms; result:',fullHoleAdvice?.source||fullHoleAdvice?.action);
assert.ok(fullHoleElapsed<3000,'Full-shoe hole-card composition must remain responsive');
assert.ok(fullHoleAdvice&&fullHoleAdvice.source==='composition','A full six-deck hole-card/peek composition must return a complete EV rather than freeze or silently fall back');
const fullSplitShoe=fullShoe.slice();
for(const rank of ['8','8','6']){
  const index=fullSplitShoe.findIndex(card=>card.r===rank);
  assert.notEqual(index,-1,'Full-shoe split scenario must contain the known '+rank+' card');
  fullSplitShoe.splice(index,1);
}
const fullSplitStart=Date.now();
const fullSplitAdvice=E.recommendComposition(c('8','8'),'6',fullSplitShoe,'france');
const fullSplitElapsed=Date.now()-fullSplitStart;
assert.ok(['split-composition','split-cap'].includes(fullSplitAdvice?.source),'A full six-deck split must return a complete EV or an explicit cap fallback');
console.log('Full six-deck initial split (four-hand limit): '+fullSplitElapsed+'ms; '+fullSplitAdvice.source);
if(fullSplitAdvice.source==='split-composition'){
  assert.ok(Number.isFinite(fullSplitAdvice.values.split),'A completed full-shoe split EV must be finite');
  assert.ok(fullSplitElapsed<3000,'A completed four-hand split must remain responsive');
}else{
  assert.equal(fullSplitAdvice.values,undefined,'A capped full-shoe split must not expose partial EV');
  assert.ok(fullSplitElapsed<2500,'The four-hand fallback must be returned promptly when the exact state cap is reached');
}

const oneDeckSplitShoe=E.createShoe(()=>0.5,1).filter(card=>!card.cut);
for(const rank of ['8','8','6']){
  const index=oneDeckSplitShoe.findIndex(card=>card.r===rank);
  assert.notEqual(index,-1,'One-deck split scenario must contain the known '+rank+' card');
  oneDeckSplitShoe.splice(index,1);
}
const oneDeckSplitStart=Date.now();
const oneDeckSplitAdvice=E.recommendComposition(c('8','8'),'6',oneDeckSplitShoe,'france');
const oneDeckSplitElapsed=Date.now()-oneDeckSplitStart;
console.log('Full one-deck initial split (four-hand limit): '+oneDeckSplitElapsed+'ms; '+oneDeckSplitAdvice?.source);
assert.ok(['split-composition','split-cap'].includes(oneDeckSplitAdvice?.source),'A one-deck split must return a complete EV or an explicit cap fallback');
if(oneDeckSplitAdvice.source==='split-composition'){
  assert.ok(Number.isFinite(oneDeckSplitAdvice.values.split),'A completed one-deck split EV must be finite');
  assert.ok(oneDeckSplitElapsed<3000,'A completed one-deck split must remain responsive');
}else{
  assert.equal(oneDeckSplitAdvice.values,undefined,'A capped one-deck split must not expose partial EV');
  assert.ok(oneDeckSplitElapsed<2500,'The one-deck fallback must be returned promptly when the exact state cap is reached');
}

const fullUSSplitShoe=fullShoe.slice();
const takeFullCard=rank=>{
  const index=fullUSSplitShoe.findIndex(card=>card.r===rank);
  assert.notEqual(index,-1,'Full-shoe US split fixture must contain '+rank);
  return fullUSSplitShoe.splice(index,1)[0];
};
takeFullCard('8');takeFullCard('8');takeFullCard('6');
const fullUSHidden=takeFullCard('5');
E.setMaxSplitHands(4);E.setSplitAcesOneCard(true);E.setResplitAces(false);
const fullUSSplitStart=Date.now();
const fullUSSplitAdvice=E.recommendComposition(c('8','8'),'6',fullUSSplitShoe,'usS17',false,fullUSHidden);
const fullUSSplitElapsed=Date.now()-fullUSSplitStart;
assert.ok(['split-composition','split-cap'].includes(fullUSSplitAdvice?.source),'Full-shoe US split must return an exact EV or an explicit cap fallback');
assert.ok(fullUSSplitElapsed<3000,'Full-shoe US split search must remain bounded by the existing state cap');
if(fullUSSplitAdvice.source==='split-composition')assert.ok(Number.isFinite(fullUSSplitAdvice.values.split),'Completed full-shoe US split EV must be finite');
else assert.equal(fullUSSplitAdvice.values,undefined,'A capped US split must not expose partial EV');
console.log('Full six-deck US hole-card split bounded runtime:',fullUSSplitElapsed+'ms; result:',fullUSSplitAdvice.source);
E.setMaxSplitHands(4);E.setSplitAcesOneCard(true);E.setResplitAces(false);


const smallEnhcSplit=E.recommendComposition(c('8','8'),'6',c('2','3','4','5','6','7','8','9','10','A'));
assert.equal(smallEnhcSplit.source,'split-composition','The exact ENHC dealer distribution should complete this small re-split search');
assert.ok(Number.isFinite(smallEnhcSplit.values.split),'Completed small-shoe ENHC split EV must be finite');
const frenchTenSplit=E.recommendComposition(c('10','J'),'6',c('2','3','4','5','6','7','8','9','10','A'),'france');
assert.ok(['split-composition','split-cap'].includes(frenchTenSplit?.source),'French same-value tens must enter the exact split solver or return an explicit cap');
if(frenchTenSplit.source==='split-composition')assert.ok(Number.isFinite(frenchTenSplit.values.split),'Completed French ten-value split EV must be finite');
else assert.equal(frenchTenSplit.values,undefined,'A capped French ten-value split must not expose partial EV');
assert.equal(E.recommendComposition(c('10','J'),'6',c('2','3','4','5','6','7','8','9','10','A'),'usS17',false,{r:'2',s:'♦'}).source,'composition','US same-rank split rules must not treat ten and jack as a pair');
const usSmallHoleSplit=E.recommendComposition(c('8','8'),'6',c('2','3','4','5','6','7','8','9','10','A'),'usS17',false,{r:'2',s:'♦'});
assert.ok(['split-composition','split-cap'].includes(usSmallHoleSplit?.source),'US hole-card split must return a complete EV or explicit cap');
if(usSmallHoleSplit.source==='split-composition')assert.ok(Number.isFinite(usSmallHoleSplit.values.split),'Completed US hole-card split EV must be finite');
else assert.equal(usSmallHoleSplit.values,undefined,'A capped US hole-card split must not expose partial EV');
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
E.setMaxSplitHands(2);E.setSplitAcesOneCard(true);E.setResplitAces(false);
const usAceSplit=E.recommendComposition(c('A','A'),'A',[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}],'usS17',false,{r:'6',s:'♣'});
assert.equal(usAceSplit.source,'split-composition','US S17 ace pairs receive split EV when the hole card is supplied');
assert.ok(Number.isFinite(usAceSplit.values.split),'US S17 ace split EV must be finite');
const h17AceSplit=E.recommendComposition(c('A','A'),'A',[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}],'usH17',false,{r:'6',s:'♣'});
assert.equal(h17AceSplit.source,'split-composition','US H17 ace pairs receive split EV when the hole card is supplied');
assert.ok(Number.isFinite(h17AceSplit.values.split),'US H17 ace split EV must be finite');
assert.equal(E.recommendComposition(c('A','A'),'A',[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}],'usS17').source,'basic-pair','US split EV remains unavailable without the hidden hole card');
const groupedTenHoleSplit=E.recommendComposition(c('8','8'),'6',[{r:'10',s:'♠'},{r:'J',s:'♥'},{r:'Q',s:'♦'}],'usS17',false,{r:'K',s:'♣'});
assert.equal(groupedTenHoleSplit.source,'split-composition','Non-pair ten-value ranks remain equivalent during hole-card split EV');
assert.equal(groupedTenHoleSplit.values.split,2,'Four ten-value cards yield two split 18s against a dealer 16 that busts on the last ten');
E.setMaxSplitHands(4);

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


// Regression guard: dynamic profile and natural-blackjack EV copy must have EN/ES translations.
const i18nSource=require('node:fs').readFileSync(require.resolve('../i18n.js'),'utf8');
for(const phrase of [
  ' jeu, S17, sans carte fermée (ENHC), ',
  ' jeux, S17, sans carte fermée (ENHC), ',
  ' jeu, S17, carte fermée avec vérification du blackjack du croupier (peek), ',
  ' jeux, S17, carte fermée avec vérification du blackjack du croupier (peek), ',
  ' jeu, H17, carte fermée avec vérification du blackjack du croupier (peek), ',
  ' jeux, H17, carte fermée avec vérification du blackjack du croupier (peek), ',
  'Les exercices suivent la configuration sélectionnée : ',
  'Blackjack naturel — EV nette : ',
  ' unité(s) de mise initiale.',
  ' jeu · ',
  ' jeux · ',
  ' jeu · règles de la variante sélectionnée.',
  ' jeux · règles de la variante sélectionnée.'
]) assert.ok(i18nSource.includes(phrase),`Missing international translation source phrase: ${phrase}`);
assert.ok(i18nSource.includes('Natural blackjack — net EV: '),'English natural-blackjack EV translation must exist');
assert.ok(i18nSource.includes('Blackjack natural — EV neto: '),'Spanish natural-blackjack EV translation must exist');


// ENHC surrender is optional but legal when the dealer's visible card is not an ace.
E.setSurrender(true);
assert.equal(E.getProfile('france').surrender,true,'ENHC profile exposes the enabled surrender option');
assert.equal(E.canSplit(c('10','6'),'france'),false,'The test hand is not a pair and is eligible for surrender EV');
const enhcSurrender=E.recommendComposition(c('10','6'),'9',c('10','10'),'france',false,null,true);
assert.equal(enhcSurrender.values.surrender,-0.5,'ENHC surrender EV is the exact half-bet loss');
assert.equal(enhcSurrender.action,'surrender','ENHC surrender is selected when stand, hit and double are worse');
E.setSurrender(false);


// Phase A split EV: exact shared-shoe ENHC S17 enumeration, two hands max, no aces.
E.setMaxSplitHands(2);
E.setResplitAces(false);
E.setSplitAcesOneCard(true);
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');
const splitPair=c('8','8');
const splitTens=c('10','J','Q','K','10','J');
const splitAdvice=E.recommendComposition(splitPair,'6',splitTens,'france');
assert.equal(splitAdvice.source,'split-composition','Supported ENHC S17 pairs receive a split EV calculation');
assert.equal(splitAdvice.values.split,2,'Both split 18s win when the dealer busts on the remaining ten-value cards');
assert.equal(splitAdvice.action,'split','The solver compares split EV against stand, hit and double');
const mixedTenPairAdvice=E.recommendComposition(c('10','J'),'6',splitTens,'france');
assert.equal(mixedTenPairAdvice.source,'split-composition','The French equal-value rule is evaluated for mixed ten-value ranks');
assert.equal(mixedTenPairAdvice.values.split,2,'Mixed ten-value split hands are evaluated as ordinary 20s, not naturals');
E.setDoubleAfterSplit(false);
const splitTwentyOneAdvice=E.recommendComposition(c('10','10'),'6',c('A','A','10','10'),'france');
assert.ok(Math.abs(splitTwentyOneAdvice.values.split-2)<1e-10,'A 21 made on each split hand wins one unit per hand, not the natural 3:2 premium');
E.setDoubleAfterSplit(true);
assert.equal(E.recommendComposition(splitPair,'6',splitTens,'usS17').source,'basic-pair','Hole-card profiles remain outside Phase A');
assert.equal(E.recommendComposition(splitPair,'6',splitTens,'usH17').source,'basic-pair','H17 profiles remain outside Phase A');
E.setMaxSplitHands(4);
assert.equal(E.recommendComposition(splitPair,'6',splitTens,'france').source,'split-composition','Three- and four-hand limits are supported for non-ace ENHC S17 resplits');
const resplitFixture=c('8','10','2','3','4','5','6');
E.setMaxSplitHands(3);
assert.equal(E.recommendComposition(splitPair,'6',resplitFixture,'france').source,'split-composition','A three-hand resplit state is evaluated exactly');
const deterministicResplit=E.recommendComposition(splitPair,'6',c('8','10','10','10'),'france');
assert.equal(deterministicResplit.source,'split-composition');
assert.equal(deterministicResplit.values.split,2.5,'The exact initial split EV includes the beneficial future re-split branch');
E.setMaxSplitHands(2);
assert.equal(E.recommendComposition(c('A','A'),'6',splitTens,'france').source,'split-composition','Initial split aces now receive exact ENHC S17 EV');
const aceOneCardEV=E.recommendComposition(c('A','A'),'6',c('10','J','Q','K'),'france');
assert.equal(aceOneCardEV.source,'split-composition');
assert.equal(aceOneCardEV.values.split,2,'One-card split aces make two ordinary 21s that each win one unit');
E.setMaxSplitHands(3);E.setResplitAces(true);E.setSplitAcesOneCard(true);
const aceResplitShoe=[{r:'A',s:'♦'},{r:'10',s:'♠'},{r:'J',s:'♠'},{r:'Q',s:'♠'},{r:'K',s:'♠'},{r:'10',s:'♥'}];
const aceResplitEV=E.recommendComposition(c('A','A'),'6',aceResplitShoe,'france');
assert.equal(aceResplitEV.source,'split-composition','Ace re-splits are included in initial split EV when enabled');
assert.ok(Math.abs(aceResplitEV.values.split-7/3)<1e-10,'The initial EV weights the one-in-three chance that an ace appears in the first two split draws and triggers a forced re-split');
const liveAceTable=[
  {cards:[{r:'A',s:'♦'},{r:'10',s:'♣'}],bet:10,done:true,fromSplit:true,fromAces:true},
  {cards:c('A','A'),bet:10,done:false,locked:true,fromSplit:true,fromAces:true}
];
const liveAceAdvice=E.recommendTableComposition(liveAceTable,1,'6',c('10','J','Q','K'),'france');
assert.equal(liveAceAdvice.source,'table-split-composition','Live locked ace pairs use the complete table solver');
assert.equal(liveAceAdvice.action,'split','A locked ace pair can only be re-split');
const negativeAceAdvice=E.recommendTableComposition(liveAceTable,1,'A',c('10','J','Q'),'france');
assert.equal(negativeAceAdvice.source,'table-split-composition');
assert.equal(negativeAceAdvice.values.split,-3,'A forced ace re-split must preserve a negative EV when the dealer makes a natural');
E.setResplitAces(true);E.setMaxSplitHands(4);
const exhaustedAceTable=[
  {cards:c('8','8'),bet:10,done:false,fromSplit:true},
  {cards:c('A','A'),bet:10,done:false,locked:true,fromSplit:true,fromAces:true}
];
const exhaustedAceAdvice=E.recommendTableComposition(exhaustedAceTable,0,'6',c('10','10'),'france');
assert.equal(exhaustedAceAdvice.source,'table-split-composition','ENHC table solver must settle a locked ace pair when earlier draws leave fewer than two cards');
assert.ok(Number.isFinite(exhaustedAceAdvice.values.hit),'ENHC hit EV must remain exact when a later locked ace hand can no longer resplit');
const exhaustedHoleAceAdvice=E.recommendHoleCardTableComposition(exhaustedAceTable,0,'6',c('10','10'),{r:'2',s:'♣'},'usS17');
assert.equal(exhaustedHoleAceAdvice.source,'table-split-composition','Hole-card table solver must settle a locked ace pair when earlier draws leave fewer than two cards');
assert.ok(Number.isFinite(exhaustedHoleAceAdvice.values.hit),'Hole-card hit EV must remain exact when a later locked ace hand can no longer resplit');
E.setResplitAces(false);

assert.equal(E.recommendTableComposition(liveAceTable,1,'6',c('10','J','Q','K'),'usH17').source,'table-split-unsupported','US H17 ace re-splits remain outside the ENHC solver');
E.setResplitAces(false);E.setMaxSplitHands(2);
E.setMaxSplitHands(3);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const liveAdviceHands=[
  {cards:c('8','10'),bet:10,done:true,fromSplit:true},
  {cards:c('8','8'),bet:10,done:false,fromSplit:true}
];
const liveAdvice=E.recommendTableComposition(liveAdviceHands,1,'6',c('8','10','2','3','4','5','6','7'),'france');
assert.equal(liveAdvice.source,'table-split-composition','The exact live table-state solver must support an in-round non-ace re-split');
assert.ok(Number.isFinite(liveAdvice.values.split),'The live re-split EV must be calculated from the whole table state');
assert.equal(E.recommendTableComposition(liveAdviceHands,1,'6',c('8','10','2','3'),'usH17').source,'table-split-unsupported','Hole-card/H17 remains outside the live split solver');
assert.equal(E.recommendTableComposition([{cards:c('8','8'),bet:10,done:false,fromSplit:false}],0,'6',c('8','10','2'),'france').source,'table-split-unsupported','An original unsplit hand is not misclassified as a live re-split');
E.setMaxSplitHands(2);

assert.equal(E.recommendComposition(c('8','8'),'6',resplitFixture,'france',true).source,'basic-pair','A live re-split decision remains unavailable until the complete in-round table state is supplied');
E.setMaxSplitHands(4);
console.log('Phase A/B shared-shoe split EV tests passed.');


// Full six-deck performance guard: the exact solver must either finish or
// return the reference-chart fallback within a bounded amount of main-thread work.
const benchmarkFullShoe=E.SUITS.flatMap(s=>Array.from({length:6},()=>E.RANKS.map(r=>({r,s}))).flat());
const benchmarkKnown=[{r:'8',s:'♠'},{r:'8',s:'♥'},{r:'6',s:'♣'}];
const benchmarkRemaining=benchmarkFullShoe.filter(card=>!benchmarkKnown.some(known=>known.r===card.r&&known.s===card.s));
E.setMaxSplitHands(2);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const splitStarted=Date.now();
const benchmarkSplit=E.recommendComposition(benchmarkKnown.slice(0,2),'6',benchmarkRemaining,'france');
const splitElapsed=Date.now()-splitStarted;
console.log('Six-deck split solver bounded runtime:',splitElapsed+'ms; result:',benchmarkSplit?.source);
assert.ok(splitElapsed<3500,'The exact two-hand six-deck split calculation must remain within the 3.5-second responsiveness budget');
assert.equal(benchmarkSplit?.source,'split-composition','A six-deck split with a two-hand limit must complete its exact finite-shoe EV');
assert.ok(Number.isFinite(benchmarkSplit.values.split),'A completed six-deck split EV must be finite');
E.setMaxSplitHands(4);

// Eight-deck packed-key boundary: the ten-value bucket reaches 128 cards,
// exercising the high bit of the final packed byte without hash-key loss.
const benchmarkEightDeck=E.SUITS.flatMap(s=>Array.from({length:8},()=>E.RANKS.map(r=>({r,s}))).flat());
const benchmarkEightRemaining=benchmarkEightDeck.filter(card=>!benchmarkKnown.some(known=>known.r===card.r&&known.s===card.s));
const eightDeckStarted=Date.now();
const eightDeckSplit=E.recommendComposition(benchmarkKnown.slice(0,2),'6',benchmarkEightRemaining,'france');
const eightDeckElapsed=Date.now()-eightDeckStarted;
console.log('Eight-deck packed split-key boundary:',eightDeckElapsed+'ms; result:',eightDeckSplit?.source);
assert.ok(eightDeckElapsed<3500,'Eight-deck four-hand fallback must remain responsive');
assert.equal(eightDeckSplit?.source,'split-cap','The eight-deck boundary must preserve explicit no-partial-EV fallback');
