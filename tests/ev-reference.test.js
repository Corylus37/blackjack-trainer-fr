const assert=require('node:assert/strict');
const E=require('../engine.js');

// Exhaustive physical-card enumeration: deliberately does not group ten-valued cards.
const rawValue=rank=>rank==='A'?1:['10','J','Q','K'].includes(rank)?10:Number(rank);
function total(cards){
  const raw=cards.reduce((sum,c)=>sum+rawValue(c.r),0);
  const aces=cards.filter(c=>c.r==='A').length;
  return raw+(aces>0&&raw+10<=21?10:0);
}
function removeAt(cards,index){return cards.filter((_,i)=>i!==index);}
function dealerEV(dealerCards,shoe,playerTotal,playerNatural){
  const value=total(dealerCards);
  if(value>21)return playerNatural?1.5:1;
  if(value>=17){
    const natural=dealerCards.length===2&&value===21;
    return playerNatural?(natural?0:1.5):(natural?-1:value>playerTotal?-1:value<playerTotal?1:0);
  }
  if(!shoe.length)return playerNatural?1.5:(value>playerTotal?-1:value<playerTotal?1:0);
  let ev=0;
  for(let i=0;i<shoe.length;i++)ev+=dealerEV([...dealerCards,shoe[i]],removeAt(shoe,i),playerTotal,playerNatural)/shoe.length;
  return ev;
}
function standEV(playerCards,dealerRank,shoe,playerNatural=false){
  return dealerEV([{r:dealerRank}],shoe,total(playerCards),playerNatural);
}
function bestAfterDraw(playerCards,dealerRank,shoe){
  const value=total(playerCards);
  if(value>21)return -1;
  const stand=standEV(playerCards,dealerRank,shoe);
  if(!shoe.length)return stand;
  let hit=0;
  for(let i=0;i<shoe.length;i++){
    const next=[...playerCards,shoe[i]],remaining=removeAt(shoe,i);
    hit+=(valueOf(next)>21?-1:bestAfterDraw(next,dealerRank,remaining))/shoe.length;
  }
  return Math.max(stand,hit);
}
function valueOf(cards){return total(cards);}
function referenceValues(hand,dealer,shoe,fromSplit=false){
  const playerNatural=!fromSplit&&hand.length===2&&total(hand)===21&&hand.some(c=>c.r==='A');
  if(playerNatural)return {stand:standEV(hand,dealer,shoe,true),hit:null,double:null,action:'stand'};
  const stand=standEV(hand,dealer,shoe);
  let hit=0,double=0;
  for(let i=0;i<shoe.length;i++){
    const next=[...hand,shoe[i]],remaining=removeAt(shoe,i),value=total(next);
    hit+=(value>21?-1:bestAfterDraw(next,dealer,remaining))/shoe.length;
    double+=(value>21?-2:2*standEV(next,dealer,remaining))/shoe.length;
  }
  let action='stand',best=stand;
  if(hit>best+1e-10){action='hit';best=hit;}
  if(hand.length===2&&double>best+1e-10)action='double';
  return {stand,hit,double,action};
}
const scenarios=[
  {name:'hard 16 vs 6',hand:[{r:'10',s:'♠'},{r:'6',s:'♦'}],dealer:'6',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'4',s:'♥'}]},
  {name:'soft 17 vs 9',hand:[{r:'A',s:'♠'},{r:'6',s:'♦'}],dealer:'9',shoe:[{r:'2',s:'♣'},{r:'10',s:'♦'},{r:'4',s:'♠'},{r:'8',s:'♥'}]},
  {name:'hard 11 vs ace',hand:[{r:'5',s:'♠'},{r:'6',s:'♦'}],dealer:'A',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'7',s:'♦'},{r:'3',s:'♥'},{r:'4',s:'♣'}]},
  {name:'three-card 21 vs 6',hand:[{r:'7',s:'♠'},{r:'7',s:'♦'},{r:'7',s:'♥'}],dealer:'6',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'4',s:'♥'}]},
  {name:'natural 21 vs ace',hand:[{r:'A',s:'♠'},{r:'K',s:'♦'}],dealer:'A',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'7',s:'♦'},{r:'3',s:'♥'},{r:'4',s:'♣'}]},
  {name:'split 21 vs 6',hand:[{r:'A',s:'♠'},{r:'10',s:'♦'}],dealer:'6',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'4',s:'♥'}],fromSplit:true},
  {name:'soft 18 vs ten',hand:[{r:'A',s:'♠'},{r:'7',s:'♦'}],dealer:'10',shoe:[{r:'10',s:'♣'},{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'4',s:'♥'},{r:'5',s:'♣'}]}
];
for(const scenario of scenarios){
  const expected=referenceValues(scenario.hand,scenario.dealer,scenario.shoe,scenario.fromSplit===true);
  const actual=E.recommendComposition(scenario.hand,scenario.dealer,scenario.shoe,'france',scenario.fromSplit===true);
  assert.ok(actual&&actual.source==='composition',scenario.name+': engine must return composition EV');
  for(const key of ['stand','hit','double']){
    if(expected[key]===null)assert.equal(actual.values[key],null,scenario.name+': '+key+' should be unavailable for a natural');
    else assert.ok(Math.abs(actual.values[key]-expected[key])<1e-10,scenario.name+': '+key+' EV mismatch: '+actual.values[key]+' vs '+expected[key]);
  }
  assert.equal(actual.action,expected.action,scenario.name+': optimal action mismatch');
}
console.log('Finite-shoe EV matches independent exhaustive physical-card enumeration in all scenarios.');
