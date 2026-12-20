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
  let hit=0,double=hand.length===2?0:null;
  for(let i=0;i<shoe.length;i++){
    const next=[...hand,shoe[i]],remaining=removeAt(shoe,i),value=total(next);
    hit+=(value>21?-1:bestAfterDraw(next,dealer,remaining))/shoe.length;
    if(double!==null)double+=(value>21?-2:2*standEV(next,dealer,remaining))/shoe.length;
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
// Independent physical-card reference for insurance, including the hidden hole card.
function referenceInsuranceEV(unseen){
  if(!unseen.length)return null;
  const natural=unseen.filter(card=>['10','J','Q','K'].includes(card.r)).length;
  const probability=natural/unseen.length;
  const net=unseen.reduce((sum,card)=>sum+(['10','J','Q','K'].includes(card.r)?2:-1),0)/unseen.length;
  return {natural,probability,netPerInsuranceUnit:net,netPerInitialBet:net/2};
}
const insuranceCases=[
  {name:'ENHC immediate-next-card snapshot only',shoe:[{r:'10',s:'♠'},{r:'J',s:'♥'},{r:'2',s:'♦'},{r:'3',s:'♣'}],hidden:null},
  {name:'US hidden ten-valued card',shoe:[{r:'J',s:'♥'},{r:'2',s:'♦'},{r:'3',s:'♣'}],hidden:{r:'Q',s:'♠'}},
  {name:'US hidden low card',shoe:[{r:'10',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♣'}],hidden:{r:'5',s:'♥'}}
];
for(const scenario of insuranceCases){
  const unseen=[...scenario.shoe,...(scenario.hidden?[scenario.hidden]:[])],expected=referenceInsuranceEV(unseen),actual=E.insuranceEV(scenario.shoe,scenario.hidden);
  assert.equal(actual.probability,expected.probability,scenario.name+': probability must match physical-card enumeration');
  assert.equal(actual.evPerInsuranceUnit,expected.netPerInsuranceUnit,scenario.name+': net EV per insurance stake must match physical-card enumeration');
  assert.equal(actual.evPerInitialBet,expected.netPerInitialBet,scenario.name+': net EV per original wager must match physical-card enumeration');
  assert.equal(actual.tenValueCards,expected.natural,scenario.name+': all ten-valued ranks must be counted');
}
console.log('Immediate-next-card insurance EV matches independent physical-card enumeration, including hidden hole cards; ENHC player-action timing is handled separately by the UI.');

// Independent 13-rank physical-card enumeration for US hole-card games.
// The dealer hole card stays latent; after each player draw, posterior weights
// are updated using the physical cards still available outside that hole card.
const physicalRanks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const physicalRaw=i=>i===0?1:i>=9?10:i+1;
const physicalAce=i=>i===0?1:0;
const physicalTotal=(raw,aces)=>raw+(aces>0&&raw+10<=21?10:0);
function referenceHoleCardValues(hand,dealerRank,shoe,hidden,soft17='stand',fromSplit=false){
  const unseen=[...shoe,hidden],counts=Array(13).fill(0);
  for(const card of unseen)counts[physicalRanks.indexOf(card.r)]++;
  const forbidden=dealerRank==='A'?9:['10','J','Q','K'].includes(dealerRank)?0:-1;
  const allowed=counts.reduce((sum,n,i)=>sum+(i===forbidden?0:n),0);
  const remove=(cs,i)=>{const next=cs.slice();next[i]--;return next;};
  const upRaw=dealerRank==='A'?1:10===Number(dealerRank)?10:['J','Q','K'].includes(dealerRank)?10:Number(dealerRank);
  const upAces=dealerRank==='A'?1:0;
  const scenarios=[];
  for(let i=0;i<13;i++)if(i!==forbidden&&counts[i])scenarios.push({counts:remove(counts,i),hole:i,weight:counts[i]/allowed});
  const dealerMemo=new Map(),playerMemo=new Map();
  function dealerEV(cs,raw,aces,n,playerTotal){
    const key=cs.join(',')+'|'+raw+'|'+aces+'|'+n+'|'+playerTotal;
    if(dealerMemo.has(key))return dealerMemo.get(key);
    const value=physicalTotal(raw,aces),soft=aces>0&&raw+10<=21;
    if(value>21){dealerMemo.set(key,1);return 1;}
    const hit=value<17||(value===17&&soft&&soft17==='hit');
    if(!hit){const natural=n===2&&value===21;const result=natural?-1:value>playerTotal?-1:value<playerTotal?1:0;dealerMemo.set(key,result);return result;}
    const left=cs.reduce((sum,n)=>sum+n,0);
    if(!left){const result=value>playerTotal?-1:value<playerTotal?1:0;dealerMemo.set(key,result);return result;}
    let ev=0;
    for(let i=0;i<13;i++)if(cs[i])ev+=(cs[i]/left)*dealerEV(remove(cs,i),raw+physicalRaw(i),aces+physicalAce(i),n+1,playerTotal);
    dealerMemo.set(key,ev);return ev;
  }
  function standEV(states,raw,aces){
    const playerTotal=physicalTotal(raw,aces);
    return states.reduce((sum,s)=>sum+s.weight*dealerEV(s.counts,upRaw+physicalRaw(s.hole),upAces+physicalAce(s.hole),2,playerTotal),0);
  }
  function branches(states){
    const p=Array(13).fill(0);
    for(const s of states){const left=s.counts.reduce((sum,n)=>sum+n,0);if(left)for(let i=0;i<13;i++)if(s.counts[i])p[i]+=s.weight*s.counts[i]/left;}
    return p.map((probability,i)=>{
      if(!probability)return null;
      const next=[];
      for(const s of states){const left=s.counts.reduce((sum,n)=>sum+n,0);if(!left||!s.counts[i])continue;const joint=s.weight*s.counts[i]/left;next.push({...s,counts:remove(s.counts,i),weight:joint/probability});}
      return {i,probability,states:next};
    }).filter(Boolean);
  }
  function bestAfterDraw(states,raw,aces){
    if(physicalTotal(raw,aces)>21)return -1;
    const key=raw+'|'+aces+'|'+states.map(s=>s.counts.join(',')+':'+s.weight.toPrecision(14)).join(';');
    if(playerMemo.has(key))return playerMemo.get(key);
    let best=standEV(states,raw,aces),hit=0;
    for(const b of branches(states)){const r=raw+physicalRaw(b.i),a=aces+physicalAce(b.i);hit+=b.probability*(physicalTotal(r,a)>21?-1:bestAfterDraw(b.states,r,a));}
    best=Math.max(best,hit);playerMemo.set(key,best);return best;
  }
  let raw=0,aces=0;
  for(const card of hand){const i=physicalRanks.indexOf(card.r);raw+=physicalRaw(i);aces+=physicalAce(i);}
  const natural=!fromSplit&&hand.length===2&&physicalTotal(raw,aces)===21;
  const stand=standEV(scenarios,raw,aces);
  if(natural)return {stand,hit:null,double:null,action:'stand'};
  let hit=0,double=hand.length===2?0:null;
  for(const b of branches(scenarios)){
    const r=raw+physicalRaw(b.i),a=aces+physicalAce(b.i),total=physicalTotal(r,a);
    hit+=b.probability*(total>21?-1:bestAfterDraw(b.states,r,a));
    if(double!==null)double+=b.probability*(total>21?-2:2*standEV(b.states,r,a));
  }
  let action='stand',best=stand;
  if(hit>best+1e-10){action='hit';best=hit;}
  if(hand.length===2&&double>best+1e-10)action='double';
  return {stand,hit,double,action};
}
const holeCardScenarios=[
  {name:'US S17 hard 16 vs ten after peek',hand:[{r:'10',s:'♠'},{r:'6',s:'♦'}],dealer:'10',shoe:['2','3','4','5','7','8'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]})),hidden:{r:'6',s:'♣'},soft17:'stand'},
  {name:'US H17 soft 18 vs two',hand:[{r:'A',s:'♠'},{r:'7',s:'♦'}],dealer:'2',shoe:['A','3','4','5','6','7'].map((r,i)=>({r,s:['♣','♥','♦','♣','♠','♥'][i]})),hidden:{r:'8',s:'♣'},soft17:'hit'},
  {name:'US S17 hard 11 vs ace after peek',hand:[{r:'5',s:'♠'},{r:'6',s:'♦'}],dealer:'A',shoe:['2','3','4','5','6','7','8','9','10'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]})),hidden:{r:'4',s:'♣'},soft17:'stand'},
  {name:'US S17 hard 5 vs six with repeated low cards',hand:[{r:'2',s:'♠'},{r:'3',s:'♦'}],dealer:'6',shoe:['2','3','3','4','4','5','6','7'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]})),hidden:{r:'8',s:'♣'},soft17:'stand'},
  {name:'US H17 hard 11 vs six with repeated ranks',hand:[{r:'5',s:'♠'},{r:'6',s:'♦'}],dealer:'6',shoe:['2','2','3','3','4','5','6','7','8'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]})),hidden:{r:'9',s:'♣'},soft17:'hit'}
];
for(const scenario of holeCardScenarios){
  const profile=scenario.soft17==='hit'?'usH17':'usS17';
  const expected=referenceHoleCardValues(scenario.hand,scenario.dealer,scenario.shoe,scenario.hidden,scenario.soft17);
  const actual=E.recommendComposition(scenario.hand,scenario.dealer,scenario.shoe,profile,false,scenario.hidden);
  assert.ok(actual&&actual.source==='composition',scenario.name+': US hole-card composition EV must be available');
  for(const key of ['stand','hit','double'])assert.ok(Math.abs(actual.values[key]-expected[key])<1e-10,scenario.name+': '+key+' EV mismatch '+actual.values[key]+' vs '+expected[key]);
  assert.equal(actual.action,expected.action,scenario.name+': optimal action must match independent physical-card reference');
}
console.log('US S17/H17 hole-card EV matches independent 13-rank physical-card enumeration.');
console.log('Finite-shoe EV matches independent exhaustive physical-card enumeration in all scenarios.');


// Late surrender has an exact, constant net EV of -0.5 initial bets after a successful peek.
const lateDeck=E.SUITS.flatMap(s=>E.RANKS.map(r=>({r,s})));
const lateHand=[{r:'10',s:'♣'},{r:'6',s:'♦'}],lateUp={r:'10',s:'♥'},lateHole={r:'6',s:'♠'};
const lateUsed=[...lateHand,lateUp,lateHole];
const lateRemaining=lateDeck.filter(card=>!lateUsed.some(known=>known.r===card.r&&known.s===card.s));
E.setSurrender(true);
const late=E.recommendComposition(lateHand,'10',lateRemaining,'usS17',false,lateHole,true);
assert.equal(late.values.surrender,-0.5,'Surrender EV must be an exact half-bet loss');
assert.equal(late.action,'surrender','The exact EV selector must choose surrender for hard 16 versus dealer 10');
E.setSurrender(false);
console.log('Late-surrender EV matches its exact half-bet settlement value.');


// Independent split reference: recurse over physical cards (including suits),
// keep both split hands in one state, and play the dealer once after both hands.
function physicalHandTotal(cards){return total(cards);}
function physicalHandCanDouble(hand,mode='any-two'){
  if(hand.cards.length!==2)return false;
  if(mode==='any-two')return true;
  const raw=hand.cards.reduce((sum,c)=>sum+rawValue(c.r),0),aces=hand.cards.filter(c=>c.r==='A').length;
  const soft=aces>0&&raw+10<=21;
  return !soft&&(mode==='hard-9-11'?raw>=9&&raw<=11:raw>=10&&raw<=11);
}
function physicalJointPayout(hands,dealerCards,dealerBust,dealerNatural){
  return hands.reduce((sum,h)=>{
    const player=physicalHandTotal(h.cards),bet=h.bet;
    if(player>21||dealerNatural)return sum-bet;
    if(dealerBust||player>physicalHandTotal(dealerCards))return sum+bet;
    if(player<physicalHandTotal(dealerCards))return sum-bet;
    return sum;
  },0);
}
function physicalDealerJoint(hands,dealerCards,shoe){
  if(hands.every(h=>physicalHandTotal(h.cards)>21))return -hands.reduce((s,h)=>s+h.bet,0);
  const dealer=physicalHandTotal(dealerCards);
  if(dealer>21)return physicalJointPayout(hands,dealerCards,true,false);
  if(dealer>=17)return physicalJointPayout(hands,dealerCards,false,dealerCards.length===2&&dealer===21);
  if(!shoe.length)return physicalJointPayout(hands,dealerCards,false,false);
  let ev=0;
  for(let i=0;i<shoe.length;i++)ev+=physicalDealerJoint(hands,[...dealerCards,shoe[i]],removeAt(shoe,i))/shoe.length;
  return ev;
}
function physicalSplitContinuation(hands,index,shoe,dealerUp,doubleMode='any-two',das=true,maxHands=2){
  while(index<hands.length&&(hands[index].done||physicalHandTotal(hands[index].cards)>=21))index++;
  if(index>=hands.length)return physicalDealerJoint(hands,[{r:dealerUp}],shoe);
  const stood=hands.map(h=>({...h,cards:[...h.cards]}));stood[index].done=true;
  let best=physicalSplitContinuation(stood,index+1,shoe,dealerUp,doubleMode,das,maxHands);
  if(shoe.length){
    let hit=0,doubled=0;
    for(let i=0;i<shoe.length;i++){
      const remaining=removeAt(shoe,i),cards=[...hands[index].cards,shoe[i]],bustOr21=physicalHandTotal(cards)>=21;
      const next=hands.map(h=>({...h,cards:[...h.cards]}));
      next[index]={...hands[index],cards,done:bustOr21};
      hit+=physicalSplitContinuation(next,bustOr21?index+1:index,remaining,dealerUp,doubleMode,das,maxHands)/shoe.length;
      if(das&&physicalHandCanDouble(hands[index],doubleMode)){
        const doubledHands=hands.map(h=>({...h,cards:[...h.cards]}));
        doubledHands[index]={...hands[index],cards,bet:hands[index].bet*2,done:true};
        doubled+=physicalSplitContinuation(doubledHands,index+1,remaining,dealerUp,doubleMode,das,maxHands)/shoe.length;
      }
    }
    best=Math.max(best,hit);
    if(das&&physicalHandCanDouble(hands[index],doubleMode))best=Math.max(best,doubled);
  }
  const current=hands[index].cards;
  const canResplit=current.length===2&&current[0].r!=='A'&&rawValue(current[0].r)===rawValue(current[1].r)&&hands.length<maxHands;
  if(canResplit&&shoe.length>=2){
    let resplit=0;
    for(let first=0;first<shoe.length;first++){
      const afterFirst=removeAt(shoe,first);
      for(let second=0;second<afterFirst.length;second++){
        const afterSecond=removeAt(afterFirst,second);
        const firstCards=[current[0],shoe[first]],secondCards=[current[1],afterFirst[second]];
        const firstHand={cards:firstCards,bet:hands[index].bet,done:physicalHandTotal(firstCards)>=21};
        const secondHand={cards:secondCards,bet:hands[index].bet,done:physicalHandTotal(secondCards)>=21};
        const next=hands.map(h=>({...h,cards:[...h.cards]}));
        next.splice(index,1,firstHand,secondHand);
        resplit+=physicalSplitContinuation(next,index,afterSecond,dealerUp,doubleMode,das,maxHands)/(shoe.length*afterFirst.length);
      }
    }
    best=Math.max(best,resplit);
  }
  return best;
}
function physicalSplitContinuationStats(hands,index,shoe,dealerUp,doubleMode='any-two',das=true,maxHands=2,memo=new Map()){
  while(index<hands.length&&(hands[index].done||physicalHandTotal(hands[index].cards)>=21))index++;
  const handsKey=hands.map(h=>h.cards.map(c=>c.r).join('.')+':'+h.bet+':'+(h.done?1:0)+':'+(h.locked?1:0)).join('|');
  const shoeKey=shoe.map(c=>c.r).sort().join(',');
  const key=index+'|'+handsKey+'|'+shoeKey;
  if(memo.has(key))return memo.get(key);
  if(index>=hands.length){
    const tenCount=shoe.filter(card=>rawValue(card.r)===10).length;
    const result={ev:physicalDealerJoint(hands,[{r:dealerUp}],shoe),insuranceProbability:dealerUp==='A'&&shoe.length?tenCount/shoe.length:0};
    memo.set(key,result);return result;
  }
  const current=hands[index].cards;
  const stood=hands.map(h=>({...h,cards:[...h.cards]}));stood[index].done=true;
  let best=physicalSplitContinuationStats(stood,index+1,shoe,dealerUp,doubleMode,das,maxHands,memo);
  if(!hands[index].locked&&shoe.length){
    let hitEV=0,hitProbability=0,doubleEV=0,doubleProbability=0;
    for(let i=0;i<shoe.length;i++){
      const remaining=removeAt(shoe,i),cards=[...current,shoe[i]],done=physicalHandTotal(cards)>=21;
      const next=hands.map(h=>({...h,cards:[...h.cards]}));next[index]={...hands[index],cards,done};
      const hit=physicalSplitContinuationStats(next,done?index+1:index,remaining,dealerUp,doubleMode,das,maxHands,memo);
      hitEV+=hit.ev/shoe.length;hitProbability+=hit.insuranceProbability/shoe.length;
      if(das&&physicalHandCanDouble(hands[index],doubleMode)){
        const doubled=hands.map(h=>({...h,cards:[...h.cards]}));doubled[index]={...hands[index],cards,bet:hands[index].bet*2,done:true};
        const dbl=physicalSplitContinuationStats(doubled,index+1,remaining,dealerUp,doubleMode,das,maxHands,memo);
        doubleEV+=dbl.ev/shoe.length;doubleProbability+=dbl.insuranceProbability/shoe.length;
      }
    }
    if(hitEV>best.ev)best={ev:hitEV,insuranceProbability:hitProbability};
    if(das&&physicalHandCanDouble(hands[index],doubleMode)&&doubleEV>best.ev)best={ev:doubleEV,insuranceProbability:doubleProbability};
  }
  const canResplit=current.length===2&&current[0].r!=='A'&&rawValue(current[0].r)===rawValue(current[1].r)&&hands.length<maxHands;
  if(canResplit&&shoe.length>=2){
    let resplitEV=0,resplitProbability=0;
    for(let first=0;first<shoe.length;first++){
      const afterFirst=removeAt(shoe,first);
      for(let second=0;second<afterFirst.length;second++){
        const afterSecond=removeAt(afterFirst,second);
        const firstCards=[current[0],shoe[first]],secondCards=[current[1],afterFirst[second]];
        const firstHand={cards:firstCards,bet:hands[index].bet,done:physicalHandTotal(firstCards)>=21};
        const secondHand={cards:secondCards,bet:hands[index].bet,done:physicalHandTotal(secondCards)>=21};
        const next=hands.map(h=>({...h,cards:[...h.cards]}));next.splice(index,1,firstHand,secondHand);
        const result=physicalSplitContinuationStats(next,index,afterSecond,dealerUp,doubleMode,das,maxHands,memo);
        const probability=1/(shoe.length*afterFirst.length);
        resplitEV+=probability*result.ev;resplitProbability+=probability*result.insuranceProbability;
      }
    }
    if(resplitEV>best.ev)best={ev:resplitEV,insuranceProbability:resplitProbability};
  }
  memo.set(key,best);return best;
}
function physicalSplitReferenceStats(pair,dealerUp,shoe,doubleMode='any-two',das=true,maxHands=2){
  let ev=0,insuranceProbability=0;
  const memo=new Map();
  for(let first=0;first<shoe.length;first++){
    const afterFirst=removeAt(shoe,first),pFirst=1/shoe.length;
    for(let second=0;second<afterFirst.length;second++){
      const afterSecond=removeAt(afterFirst,second),pSecond=1/afterFirst.length;
      const firstCards=[pair[0],shoe[first]],secondCards=[pair[1],afterFirst[second]];
      const hands=[
        {cards:firstCards,bet:1,done:physicalHandTotal(firstCards)>=21},
        {cards:secondCards,bet:1,done:physicalHandTotal(secondCards)>=21}
      ];
      const result=physicalSplitContinuationStats(hands,0,afterSecond,dealerUp,doubleMode,das,maxHands,memo);
      ev+=pFirst*pSecond*result.ev;
      insuranceProbability+=pFirst*pSecond*result.insuranceProbability;
    }
  }
  return {ev,insuranceProbability};
}
function physicalAceSplitContinuation(hands,index,shoe,dealerUp,options={}) {
  const {oneCard=true,resplit=false,maxHands=2,doubleMode='any-two',das=true}=options;
  while(index<hands.length&&(hands[index].done||physicalHandTotal(hands[index].cards)>=21))index++;
  if(index>=hands.length)return physicalDealerJoint(hands,[{r:dealerUp}],shoe);
  const hand=hands[index],cards=hand.cards,acePair=cards.length===2&&cards.every(card=>card.r==='A');
  const splitBranch=()=>{
    if(!acePair||!resplit||hands.length>=maxHands||shoe.length<2)return null;
    let ev=0;
    for(let first=0;first<shoe.length;first++){
      const afterFirst=removeAt(shoe,first);
      for(let second=0;second<afterFirst.length;second++){
        const afterSecond=removeAt(afterFirst,second);
        const firstCards=[cards[0],shoe[first]],secondCards=[cards[1],afterFirst[second]];
        const firstPair=firstCards.every(card=>card.r==='A'),secondPair=secondCards.every(card=>card.r==='A');
        const canFirstResplit=firstPair&&resplit&&hands.length+1<maxHands,canSecondResplit=secondPair&&resplit&&hands.length+1<maxHands;
        const firstHand={cards:firstCards,bet:hand.bet,locked:oneCard,done:oneCard?!canFirstResplit:physicalHandTotal(firstCards)>=21};
        const secondHand={cards:secondCards,bet:hand.bet,locked:oneCard,done:oneCard?!canSecondResplit:physicalHandTotal(secondCards)>=21};
        const next=hands.map(h=>({...h,cards:[...h.cards]}));next.splice(index,1,firstHand,secondHand);
        ev+=physicalAceSplitContinuation(next,index,afterSecond,dealerUp,options)/(shoe.length*afterFirst.length);
      }
    }
    return ev;
  };
  if(hand.locked){
    const forced=splitBranch();
    if(forced!==null)return forced;
    const next=hands.map(h=>({...h,cards:[...h.cards]}));next[index].done=true;
    return physicalAceSplitContinuation(next,index+1,shoe,dealerUp,options);
  }
  const stood=hands.map(h=>({...h,cards:[...h.cards]}));stood[index].done=true;
  let best=physicalAceSplitContinuation(stood,index+1,shoe,dealerUp,options);
  if(shoe.length){
    let hit=0,doubled=0;
    for(let i=0;i<shoe.length;i++){
      const remaining=removeAt(shoe,i),drawn=[...cards,shoe[i]],done=physicalHandTotal(drawn)>=21;
      const next=hands.map(h=>({...h,cards:[...h.cards]}));next[index]={...hand,cards:drawn,done,locked:false};
      hit+=physicalAceSplitContinuation(next,done?index+1:index,remaining,dealerUp,options)/shoe.length;
      if(das&&physicalHandCanDouble(hand,doubleMode)){
        const doubledHands=hands.map(h=>({...h,cards:[...h.cards]}));doubledHands[index]={...hand,cards:drawn,bet:hand.bet*2,done:true,locked:false};
        doubled+=physicalAceSplitContinuation(doubledHands,index+1,remaining,dealerUp,options)/shoe.length;
      }
    }
    best=Math.max(best,hit);
    if(das&&physicalHandCanDouble(hand,doubleMode))best=Math.max(best,doubled);
  }
  const resplitEV=splitBranch();
  if(resplitEV!==null)best=Math.max(best,resplitEV);
  return best;
}
function physicalAceSplitReference(pair,dealerUp,shoe,options={}) {
  let ev=0;
  for(let first=0;first<shoe.length;first++){
    const afterFirst=removeAt(shoe,first);
    for(let second=0;second<afterFirst.length;second++){
      const afterSecond=removeAt(afterFirst,second);
      const firstCards=[pair[0],shoe[first]],secondCards=[pair[1],afterFirst[second]];
      const firstPair=firstCards.every(card=>card.r==='A'),secondPair=secondCards.every(card=>card.r==='A');
      const {oneCard=true,resplit=false,maxHands=2}=options;
      const firstCan=firstPair&&resplit&&maxHands>2,secondCan=secondPair&&resplit&&maxHands>2;
      const firstHand={cards:firstCards,bet:1,locked:oneCard,done:oneCard?!firstCan:physicalHandTotal(firstCards)>=21};
      const secondHand={cards:secondCards,bet:1,locked:oneCard,done:oneCard?!secondCan:physicalHandTotal(secondCards)>=21};
      ev+=physicalAceSplitContinuation([firstHand,secondHand],0,afterSecond,dealerUp,options)/(shoe.length*afterFirst.length);
    }
  }
  return ev;
}
function physicalSplitReference(pair,dealerUp,shoe,doubleMode='any-two',das=true,maxHands=2){
  let ev=0;
  for(let first=0;first<shoe.length;first++){
    const afterFirst=removeAt(shoe,first),pFirst=1/shoe.length;
    for(let second=0;second<afterFirst.length;second++){
      const afterSecond=removeAt(afterFirst,second),pSecond=1/afterFirst.length;
      const firstCards=[pair[0],shoe[first]],secondCards=[pair[1],afterFirst[second]];
      const hands=[
        {cards:firstCards,bet:1,done:physicalHandTotal(firstCards)>=21},
        {cards:secondCards,bet:1,done:physicalHandTotal(secondCards)>=21}
      ];
      ev+=pFirst*pSecond*physicalSplitContinuation(hands,0,afterSecond,dealerUp,doubleMode,das,maxHands);
    }
  }
  return ev;
}
function physicalLiveTableActionReference(hands,index,shoe,dealerUp,doubleMode='any-two',das=true,maxHands=2){
  const copy=source=>source.map(h=>({...h,cards:[...h.cards]}));
  const values={};
  const stood=copy(hands);stood[index].done=true;
  values.stand=physicalSplitContinuation(stood,index+1,shoe,dealerUp,doubleMode,das,maxHands);
  if(shoe.length){
    let hit=0,doubled=0;
    for(let i=0;i<shoe.length;i++){
      const remaining=removeAt(shoe,i),cards=[...hands[index].cards,shoe[i]],done=physicalHandTotal(cards)>=21;
      const next=copy(hands);next[index]={...hands[index],cards,done};
      hit+=physicalSplitContinuation(next,done?index+1:index,remaining,dealerUp,doubleMode,das,maxHands)/shoe.length;
      if(das&&physicalHandCanDouble(hands[index],doubleMode)){
        const doubledHands=copy(hands);doubledHands[index]={...hands[index],cards,bet:hands[index].bet*2,done:true};
        doubled+=physicalSplitContinuation(doubledHands,index+1,remaining,dealerUp,doubleMode,das,maxHands)/shoe.length;
      }
    }
    values.hit=hit;
    values.double=das&&physicalHandCanDouble(hands[index],doubleMode)?doubled:null;
  }else{values.hit=null;values.double=null;}
  const pair=hands[index].cards.length===2&&hands[index].cards[0].r!=='A'&&rawValue(hands[index].cards[0].r)===rawValue(hands[index].cards[1].r);
  if(pair&&hands.length<maxHands&&shoe.length>=2){
    let split=0;
    for(let first=0;first<shoe.length;first++){
      const afterFirst=removeAt(shoe,first);
      for(let second=0;second<afterFirst.length;second++){
        const afterSecond=removeAt(afterFirst,second);
        const firstCards=[hands[index].cards[0],shoe[first]],secondCards=[hands[index].cards[1],afterFirst[second]];
        const firstHand={cards:firstCards,bet:hands[index].bet,done:physicalHandTotal(firstCards)>=21};
        const secondHand={cards:secondCards,bet:hands[index].bet,done:physicalHandTotal(secondCards)>=21};
        const next=copy(hands);next.splice(index,1,firstHand,secondHand);
        split+=physicalSplitContinuation(next,index,afterSecond,dealerUp,doubleMode,das,maxHands)/(shoe.length*afterFirst.length);
      }
    }
    values.split=split;
  }else values.split=null;
  return values;
}
// Independent physical-card reference for split EV with a latent US hole card.
function physicalHoleDrawBranches(scenarios){
  const probabilities=new Map();
  for(const scenario of scenarios){
    if(!scenario.shoe.length)continue;
    for(const card of scenario.shoe){
      const key=card.r+'|'+card.s;
      probabilities.set(key,(probabilities.get(key)||0)+scenario.weight/scenario.shoe.length);
    }
  }
  const branches=[];
  for(const [key,probability] of probabilities){
    const [rank,suit]=key.split('|');
    const card={r:rank,s:suit},next=[];
    for(const scenario of scenarios){
      const index=scenario.shoe.findIndex(c=>c.r===rank&&c.s===suit);
      if(index<0)continue;
      next.push({...scenario,shoe:removeAt(scenario.shoe,index),weight:(scenario.weight/scenario.shoe.length)/probability});
    }
    branches.push({card,probability,scenarios:next});
  }
  return branches;
}
function physicalDealerJointRule(hands,dealerCards,shoe,soft17){
  if(hands.every(h=>physicalHandTotal(h.cards)>21))return -hands.reduce((sum,h)=>sum+h.bet,0);
  const value=physicalHandTotal(dealerCards),soft=dealerCards.some(c=>c.r==='A')&&dealerCards.reduce((sum,c)=>sum+rawValue(c.r),0)+10<=21;
  if(value>21)return physicalJointPayout(hands,dealerCards,true,false);
  const hit=value<17||(value===17&&soft&&soft17==='hit');
  if(!hit)return physicalJointPayout(hands,dealerCards,false,dealerCards.length===2&&value===21);
  if(!shoe.length)return physicalJointPayout(hands,dealerCards,false,false);
  let ev=0;
  for(let i=0;i<shoe.length;i++)ev+=physicalDealerJointRule(hands,[...dealerCards,shoe[i]],removeAt(shoe,i),soft17)/shoe.length;
  return ev;
}
function physicalHoleSplitContinuation(hands,index,scenarios,dealerUp,options){
  while(index<hands.length&&(hands[index].done||physicalHandTotal(hands[index].cards)>=21))index++;
  if(index>=hands.length)return scenarios.reduce((sum,s)=>sum+s.weight*physicalDealerJointRule(hands,[{r:dealerUp},s.hole],s.shoe,options.soft17),0);
  const hand=hands[index],cards=hand.cards,acePair=cards.length===2&&cards.every(c=>c.r==='A');
  const pair=cards.length===2&&cards[0].r===cards[1].r;
  const splitBranch=()=>{
    if(!pair||(acePair&&!options.resplit)||hands.length>=options.maxHands||!scenarios[0]?.shoe.length||scenarios[0].shoe.length<2)return null;
    let ev=0;
    for(const first of physicalHoleDrawBranches(scenarios)){
      for(const second of physicalHoleDrawBranches(first.scenarios)){
        const firstCards=[cards[0],first.card],secondCards=[cards[1],second.card];
        const firstPair=firstCards[0].r===firstCards[1].r,secondPair=secondCards[0].r===secondCards[1].r;
        const resultingCount=hands.length+1;
        const firstCan=firstPair&&(!acePair||options.resplit)&&resultingCount<options.maxHands,secondCan=secondPair&&(!acePair||options.resplit)&&resultingCount<options.maxHands;
        const firstLocked=acePair&&options.oneCard,secondLocked=acePair&&options.oneCard;
        const firstHand={cards:firstCards,bet:hand.bet,locked:firstLocked,done:firstLocked?!firstCan:physicalHandTotal(firstCards)>=21};
        const secondHand={cards:secondCards,bet:hand.bet,locked:secondLocked,done:secondLocked?!secondCan:physicalHandTotal(secondCards)>=21};
        const next=hands.map(h=>({...h,cards:[...h.cards]}));next.splice(index,1,firstHand,secondHand);
        const value=physicalHoleSplitContinuation(next,index,second.scenarios,dealerUp,options);
        ev+=first.probability*second.probability*value;
      }
    }
    return ev;
  };
  if(hand.locked){
    const forced=splitBranch();
    if(forced!==null)return forced;
    const next=hands.map(h=>({...h,cards:[...h.cards]}));next[index].done=true;
    return physicalHoleSplitContinuation(next,index+1,scenarios,dealerUp,options);
  }
  const stood=hands.map(h=>({...h,cards:[...h.cards]}));stood[index].done=true;
  let best=physicalHoleSplitContinuation(stood,index+1,scenarios,dealerUp,options);
  if(scenarios[0]?.shoe.length){
    let hit=0,doubled=0;
    for(const branch of physicalHoleDrawBranches(scenarios)){
      const drawn=[...cards,branch.card],done=physicalHandTotal(drawn)>=21;
      const next=hands.map(h=>({...h,cards:[...h.cards]}));next[index]={...hand,cards:drawn,done,locked:false};
      hit+=branch.probability*physicalHoleSplitContinuation(next,done?index+1:index,branch.scenarios,dealerUp,options);
      if(options.das&&physicalHandCanDouble(hand,options.doubleMode)){
        const doubledHands=hands.map(h=>({...h,cards:[...h.cards]}));doubledHands[index]={...hand,cards:drawn,bet:hand.bet*2,done:true,locked:false};
        doubled+=branch.probability*physicalHoleSplitContinuation(doubledHands,index+1,branch.scenarios,dealerUp,options);
      }
    }
    best=Math.max(best,hit);
    if(options.das&&physicalHandCanDouble(hand,options.doubleMode))best=Math.max(best,doubled);
  }
  const resplit=splitBranch();
  if(resplit!==null)best=Math.max(best,resplit);
  return best;
}
function physicalHoleTableReference(hands,index,dealerUp,shoe,hidden,options){
  const unseen=[...shoe,hidden];
  const isForbidden=card=>dealerUp==='A'?['10','J','Q','K'].includes(card.r):['10','J','Q','K'].includes(dealerUp)?card.r==='A':false;
  const allowed=unseen.map((card,i)=>({card,i})).filter(x=>!isForbidden(x.card));
  const scenarios=allowed.map(x=>({hole:x.card,shoe:removeAt(unseen,x.i),weight:1/allowed.length}));
  return physicalHoleSplitContinuation(hands,index,scenarios,dealerUp,options);
}
function physicalHoleSplitReference(pair,dealerUp,shoe,hidden,options){
  const unseen=[...shoe,hidden];
  const isForbidden=card=>dealerUp==='A'?['10','J','Q','K'].includes(card.r):['10','J','Q','K'].includes(dealerUp)?card.r==='A':false;
  const allowed=unseen.map((card,index)=>({card,index})).filter(x=>!isForbidden(x.card));
  const scenarios=allowed.map(candidate=>({hole:candidate.card,shoe:removeAt(unseen,candidate.index),weight:1/allowed.length}));
  let ev=0;
  for(const first of physicalHoleDrawBranches(scenarios)){
    for(const second of physicalHoleDrawBranches(first.scenarios)){
      const firstCards=[pair[0],first.card],secondCards=[pair[1],second.card];
      const acePair=pair.every(c=>c.r==='A');
      const firstPair=acePair&&firstCards.every(c=>c.r==='A'),secondPair=acePair&&secondCards.every(c=>c.r==='A');
      const firstCan=firstPair&&options.resplit&&2<options.maxHands,secondCan=secondPair&&options.resplit&&2<options.maxHands;
      const locked=acePair&&options.oneCard;
      const firstHand={cards:firstCards,bet:1,locked,done:locked?!firstCan:physicalHandTotal(firstCards)>=21};
      const secondHand={cards:secondCards,bet:1,locked,done:locked?!secondCan:physicalHandTotal(secondCards)>=21};
      ev+=first.probability*second.probability*physicalHoleSplitContinuation([firstHand,secondHand],0,second.scenarios,dealerUp,options);
    }
  }
  return ev;
}
const holeSplitScenarios=[
  {name:'US S17 split aces, one card, dealer soft 17',profile:'usS17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'A',hidden:{r:'6',s:'♣'},shoe:[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}],options:{oneCard:true,resplit:false,maxHands:2,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US H17 split aces, one card, dealer soft 17',profile:'usH17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'A',hidden:{r:'6',s:'♣'},shoe:[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}],options:{oneCard:true,resplit:false,maxHands:2,das:true,doubleMode:'any-two',soft17:'hit'}},
  {name:'US S17 split eights, peek excludes ace hole card',profile:'usS17',hand:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'10',hidden:{r:'5',s:'♠'},shoe:[{r:'A',s:'♣'},{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'4',s:'♥'},{r:'10',s:'♣'}],options:{oneCard:true,resplit:false,maxHands:2,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US S17 split eights, exact-rank re-split',profile:'usS17',hand:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'6',hidden:{r:'5',s:'♣'},shoe:[{r:'8',s:'♦'},{r:'10',s:'♠'},{r:'10',s:'♥'},{r:'10',s:'♦'}],options:{oneCard:true,resplit:false,maxHands:3,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US S17 split eights, non-pair ten ranks are value-equivalent',profile:'usS17',hand:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'6',hidden:{r:'K',s:'♣'},shoe:[{r:'10',s:'♠'},{r:'J',s:'♥'},{r:'Q',s:'♦'}],options:{oneCard:true,resplit:false,maxHands:2,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US S17 split aces: complete the later locked hand when an earlier resplit fills the table limit',profile:'usS17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'6',hidden:{r:'7',s:'♣'},shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'},{r:'4',s:'♣'}],options:{oneCard:true,resplit:true,maxHands:4,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US H17 split aces: complete the later locked hand when an earlier resplit fills the table limit',profile:'usH17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'6',hidden:{r:'7',s:'♣'},shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'},{r:'4',s:'♣'}],options:{oneCard:true,resplit:true,maxHands:4,das:true,doubleMode:'any-two',soft17:'hit'}},
  {name:'US S17 split aces: complete the later locked hand when an earlier resplit leaves one card',profile:'usS17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'6',hidden:{r:'7',s:'♣'},shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'}],options:{oneCard:true,resplit:true,maxHands:4,das:true,doubleMode:'any-two',soft17:'stand'}},
  {name:'US H17 split aces: complete the later locked hand when an earlier resplit leaves one card',profile:'usH17',hand:[{r:'A',s:'♠'},{r:'A',s:'♥'}],dealer:'6',hidden:{r:'7',s:'♣'},shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'}],options:{oneCard:true,resplit:true,maxHands:4,das:true,doubleMode:'any-two',soft17:'hit'}}
];
for(const scenario of holeSplitScenarios){
  E.setMaxSplitHands(scenario.options.maxHands);E.setDoubleAfterSplit(scenario.options.das);E.setDoubleMode(scenario.options.doubleMode);
  E.setSplitAcesOneCard(scenario.options.oneCard);E.setResplitAces(scenario.options.resplit);
  const expected=physicalHoleSplitReference(scenario.hand,scenario.dealer,scenario.shoe,scenario.hidden,scenario.options);
  const actual=E.recommendComposition(scenario.hand,scenario.dealer,scenario.shoe,scenario.profile,false,scenario.hidden);
  assert.equal(actual.source,'split-composition',scenario.name+': hole-card split EV must be available');
  assert.ok(Math.abs(actual.values.split-expected)<1e-10,scenario.name+': hole-card split EV mismatch '+actual.values.split+' vs physical '+expected);
}
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');E.setSplitAcesOneCard(true);E.setResplitAces(false);
const liveHoleAceHands=[
  {cards:[{r:'A',s:'♣'},{r:'10',s:'♣'}],bet:1,done:true,fromSplit:true,fromAces:true},
  {cards:[{r:'A',s:'♦'},{r:'A',s:'♥'}],bet:1,done:false,locked:true,fromSplit:true,fromAces:true}
];
const liveHoleAceShoe=[{r:'2',s:'♠'},{r:'3',s:'♥'},{r:'2',s:'♦'},{r:'10',s:'♠'}];
const liveHoleAceHidden={r:'6',s:'♦'};
for(const profile of ['usS17','usH17']){
  const soft17=profile==='usH17'?'hit':'stand';
  E.setMaxSplitHands(3);E.setResplitAces(true);E.setSplitAcesOneCard(true);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
  const expected=physicalHoleTableReference(liveHoleAceHands,1,'A',liveHoleAceShoe,liveHoleAceHidden,{oneCard:true,resplit:true,maxHands:3,das:true,doubleMode:'any-two',soft17});
  const actual=E.recommendHoleCardTableComposition(liveHoleAceHands,1,'A',liveHoleAceShoe,liveHoleAceHidden,profile);
  assert.equal(actual.source,'table-split-composition',profile+': live locked ace pairs must be solved with the latent hole card');
  assert.equal(actual.action,'split',profile+': a locked ace pair must force a re-split');
assert.equal(E.recommendHoleCardTableComposition(liveHoleAceHands,1,'A',liveHoleAceShoe,{r:'10',s:'♣'},profile).source,'table-split-unsupported',profile+': a hole card contradicting a successful ace peek must be rejected');

  assert.ok(Math.abs(actual.values.split-expected)<1e-10,profile+': live ace re-split EV must match physical-card posterior enumeration');
}
const liveHoleTenHands=[
  {cards:[{r:'8',s:'♣'},{r:'10',s:'♣'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'10',s:'♦'},{r:'10',s:'♥'}],bet:1,done:false,fromSplit:true}
];
const liveHoleTenShoe=[{r:'J',s:'♠'},{r:'Q',s:'♥'},{r:'K',s:'♦'},{r:'2',s:'♣'},{r:'3',s:'♠'}];
const liveHoleTenHidden={r:'5',s:'♦'};
E.setMaxSplitHands(3);E.setResplitAces(false);E.setSplitAcesOneCard(false);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const forcedTenReferenceHands=liveHoleTenHands.map(h=>({...h,cards:[...h.cards]}));forcedTenReferenceHands[1].locked=true;
const liveHoleTenExpected=physicalHoleTableReference(forcedTenReferenceHands,1,'6',liveHoleTenShoe,liveHoleTenHidden,{oneCard:false,resplit:false,maxHands:3,das:true,doubleMode:'any-two',soft17:'stand'});
const liveHoleTenActual=E.recommendHoleCardTableComposition(liveHoleTenHands,1,'6',liveHoleTenShoe,liveHoleTenHidden,'usS17');
assert.equal(liveHoleTenActual.source,'table-split-composition','Live same-rank ten pairs receive hole-card table EV');
assert.ok(Math.abs(liveHoleTenActual.values.split-liveHoleTenExpected)<1e-10,'US same-rank splitting must not mistake J/Q/K for a pair of tens');
const oneCardLeftHoleTable=E.recommendHoleCardTableComposition(
  [{cards:[{r:'8',s:'♠'},{r:'8',s:'♥'}],bet:1,done:false,fromSplit:true}],
  0,'6',[{r:'10',s:'♦'}],{r:'5',s:'♣'},'usS17'
);
assert.equal(oneCardLeftHoleTable.source,'table-split-composition','A one-card remainder still permits an exact live-table EV');
assert.equal(oneCardLeftHoleTable.values.split,null,'A re-split requiring two cards is unavailable when only one remains');
E.setMaxSplitHands(3);E.setResplitAces(true);E.setSplitAcesOneCard(true);
const oneCardLeftLockedHoleAce=E.recommendHoleCardTableComposition(
  [{cards:[{r:'A',s:'♠'},{r:'A',s:'♥'}],bet:1,done:false,locked:true,fromSplit:true}],
  0,'6',[{r:'10',s:'♦'}],{r:'5',s:'♣'},'usS17'
);
assert.equal(oneCardLeftLockedHoleAce.source,'table-split-unsupported','A locked hole-card ace hand cannot request an impossible re-split with one card left');
const oneCardLeftLockedEnhcAce=E.recommendTableComposition(
  [{cards:[{r:'A',s:'♠'},{r:'A',s:'♥'}],bet:1,done:false,locked:true,fromSplit:true}],
  0,'6',[{r:'10',s:'♦'}],'france'
);
assert.equal(oneCardLeftLockedEnhcAce.source,'table-split-unsupported','A locked ENHC ace hand cannot request an impossible re-split with one card left');
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');E.setSplitAcesOneCard(true);E.setResplitAces(false);

const splitReferenceScenarios=[
  {name:'split 8s against six, dealer busts frequently',pair:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'6',shoe:['10','J','Q','K','10','J'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'any-two',das:true},
  {name:'split 8s against ace with ENHC dealer natural risk',pair:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'A',shoe:['10','2','3','4','5','6'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'hard-9-11',das:true},
  {name:'split 8s against ten with DAS disabled',pair:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'10',shoe:['A','2','3','4','5','6'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'any-two',das:false},
  {name:'split mixed ten-value ranks under French equal-value rule',pair:[{r:'10',s:'♠'},{r:'J',s:'♥'}],dealer:'6',shoe:['10','J','Q','K','10','J'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'any-two',das:true},
  {name:'re-split ten-value cards by value under French rules',pair:[{r:'10',s:'♠'},{r:'J',s:'♥'}],dealer:'6',shoe:['10','J','Q','K','10','J'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'any-two',das:true,maxHands:3},
  {name:'re-split 8s with three-hand limit',pair:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'6',shoe:['8','10','2','3','4','5','6'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]})),mode:'any-two',das:true,maxHands:3},
  {name:'beneficial deterministic future re-split',pair:[{r:'8',s:'♠'},{r:'8',s:'♥'}],dealer:'6',shoe:['8','10','10','10'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i]})),mode:'any-two',das:true,maxHands:3},
  {name:'split 21 remains a regular 1:1 win',pair:[{r:'10',s:'♠'},{r:'10',s:'♥'}],dealer:'6',shoe:['A','A','10','10'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i]})),mode:'any-two',das:false}
];
for(const scenario of splitReferenceScenarios){
  E.setMaxSplitHands(scenario.maxHands||2);E.setDoubleAfterSplit(scenario.das);E.setDoubleMode(scenario.mode);
  const expected=physicalSplitReference(scenario.pair,scenario.dealer,scenario.shoe,scenario.mode,scenario.das,scenario.maxHands||2);
  const actual=E.recommendComposition(scenario.pair,scenario.dealer,scenario.shoe,'france');
  assert.equal(actual.source,'split-composition',scenario.name+': supported pair must be evaluated');
  assert.ok(Math.abs(actual.values.split-expected)<1e-10,scenario.name+': shared-shoe split EV mismatch '+actual.values.split+' vs physical '+expected);
}
E.setMaxSplitHands(3);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const liveTableHands=[
  {cards:[{r:'8',s:'♠'},{r:'10',s:'♣'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'8',s:'♥'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true}
];
const liveTableShoe=['8','10','2','3','4','5','6','7'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const liveExpected=physicalLiveTableActionReference(liveTableHands,1,liveTableShoe,'6','any-two',true,3);
const liveActual=E.recommendTableComposition(liveTableHands,1,'6',liveTableShoe,'france');
assert.equal(liveActual.source,'table-split-composition','Live table-state resplit EV must be available');
for(const action of ['stand','hit','double','split'])assert.ok(Math.abs(liveActual.values[action]-liveExpected[action])<1e-10,'Live table '+action+' EV must match physical-card enumeration: '+liveActual.values[action]+' vs '+liveExpected[action]);
const liveBest=Object.entries(liveExpected).filter(([action,value])=>value!==null).sort((a,b)=>b[1]-a[1])[0][0];
assert.equal(liveActual.action,liveBest,'Live table action recommendation must match the independent physical-card reference');
E.setMaxSplitHands(4);

const acePhysicalShoe=[{r:'A',s:'♦'},{r:'10',s:'♠'},{r:'J',s:'♠'},{r:'Q',s:'♠'},{r:'K',s:'♠'},{r:'10',s:'♥'}];
const acePair=[{r:'A',s:'♠'},{r:'A',s:'♥'}];
const aceSplitCases=[
  {name:'one card after split aces, no resplit',shoe:['10','J','Q','K'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i]})),options:{oneCard:true,resplit:false,maxHands:4}},
  {name:'one card after split aces with ace resplit',shoe:acePhysicalShoe,options:{oneCard:true,resplit:true,maxHands:3}},
  {name:'ace resplit disabled by two-hand cap',shoe:acePhysicalShoe,options:{oneCard:true,resplit:true,maxHands:2}},
  {name:'one locked ace hand completes when an earlier resplit fills the four-hand limit',shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'},{r:'4',s:'♣'}],options:{oneCard:true,resplit:true,maxHands:4}},
  {name:'one locked ace hand completes when an earlier resplit leaves one card',shoe:[{r:'A',s:'♦'},{r:'A',s:'♣'},{r:'A',s:'♠'},{r:'2',s:'♦'},{r:'3',s:'♥'}],options:{oneCard:true,resplit:true,maxHands:4}},
  {name:'playable split aces without one-card restriction',shoe:['2','10','3','J','4','Q'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]})),options:{oneCard:false,resplit:false,maxHands:4}}
];
for(const scenario of aceSplitCases){
  E.setSplitAcesOneCard(scenario.options.oneCard);E.setResplitAces(scenario.options.resplit);E.setMaxSplitHands(scenario.options.maxHands);
  const expected=physicalAceSplitReference(acePair,'6',scenario.shoe,scenario.options);
  const actual=E.recommendComposition(acePair,'6',scenario.shoe,'france');
  assert.equal(actual.source,'split-composition',scenario.name+': ace split EV must be available');
  assert.ok(Math.abs(actual.values.split-expected)<1e-10,scenario.name+': ace split EV mismatch '+actual.values.split+' vs physical '+expected);
}
E.setSplitAcesOneCard(true);E.setResplitAces(true);E.setMaxSplitHands(3);
const liveAceHands=[
  {cards:[{r:'A',s:'♣'},{r:'10',s:'♣'}],bet:1,done:true,fromSplit:true,fromAces:true},
  {cards:[{r:'A',s:'♦'},{r:'A',s:'♥'}],bet:1,done:false,locked:true,fromSplit:true,fromAces:true}
];
const liveAceShoe=['10','J','Q','K'].map((r,i)=>({r,s:['♠','♥','♦','♣'][i]}));
const liveAceExpected=physicalAceSplitContinuation(liveAceHands,1,liveAceShoe,'6',{oneCard:true,resplit:true,maxHands:3});
const liveAceActual=E.recommendTableComposition(liveAceHands,1,'6',liveAceShoe,'france');
assert.equal(liveAceActual.source,'table-split-composition','Live locked ace pairs must be evaluated when ace resplitting is enabled');
assert.equal(liveAceActual.action,'split','A locked ace pair must only recommend the forced re-split');
assert.ok(Math.abs(liveAceActual.values.split-liveAceExpected)<1e-10,'Live ace re-split EV must match independent physical-card enumeration');
const negativeLiveAceExpected=physicalAceSplitContinuation(liveAceHands,1,['10','J','Q'].map((r,i)=>({r,s:['♠','♥','♦'][i]})),'A',{oneCard:true,resplit:true,maxHands:3});
const negativeLiveAceActual=E.recommendTableComposition(liveAceHands,1,'A',['10','J','Q'].map((r,i)=>({r,s:['♠','♥','♦'][i]})),'france');
assert.equal(negativeLiveAceActual.source,'table-split-composition');
assert.equal(negativeLiveAceExpected,-3,'Independent physical-card reference must resolve the dealer natural against all three hands');
assert.ok(Math.abs(negativeLiveAceActual.values.split-negativeLiveAceExpected)<1e-10,'Negative forced ace re-split EV must match physical-card enumeration');

E.setSplitAcesOneCard(true);E.setResplitAces(false);E.setMaxSplitHands(4);
E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');E.setMaxSplitHands(4);
console.log('Split EV matches independent exhaustive physical-card enumeration in ENHC S17 scenarios.');


// Terminal dealer settlement is permutation-invariant: canonical hand ordering
// must preserve the exact EV in ENHC and hole-card table-state solvers.
const terminalShoe=['2','3','4','5','6','7','10','J','Q','K'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const terminalHands=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♥'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'9',s:'♦'},{r:'7',s:'♣'}],bet:2,done:true,fromSplit:true}
];
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const terminalENHC=E.recommendTableComposition(terminalHands,0,'6',terminalShoe,'france');
const terminalENHCReversed=E.recommendTableComposition([...terminalHands].reverse(),1,'6',terminalShoe,'france');
assert.equal(terminalENHC.source,'table-split-composition','Terminal ENHC table must settle through the exact shared-shoe solver');
assert.equal(terminalENHCReversed.source,'table-split-composition');
assert.ok(Math.abs(terminalENHC.values.stand-terminalENHCReversed.values.stand)<1e-12,'ENHC dealer settlement must be invariant to terminal hand order');
const terminalHole=E.recommendHoleCardTableComposition(terminalHands,0,'6',terminalShoe,{r:'5',s:'♠'},'usS17');
const terminalHoleReversed=E.recommendHoleCardTableComposition([...terminalHands].reverse(),1,'6',terminalShoe,{r:'5',s:'♠'},'usS17');
assert.equal(terminalHole.source,'table-split-composition','Terminal hole-card table must settle through the exact posterior solver');
assert.equal(terminalHoleReversed.source,'table-split-composition');
assert.ok(Math.abs(terminalHole.values.stand-terminalHoleReversed.values.stand)<1e-12,'Hole-card dealer settlement must be invariant to terminal hand order');
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
console.log('Terminal-hand permutation invariance tests passed.');


// A terminal player hand only needs a bust marker, not its exact excess total.
// Changing 22 to 25 while holding all other cards/shoe state fixed must not
// change the dealer's joint settlement EV.
const bustTerminalShoe=['4','7','9','J','Q','K','A'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const bustTerminal22=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♥'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'10',s:'♦'},{r:'10',s:'♣'},{r:'2',s:'♠'}],bet:2,done:true,fromSplit:true}
];
const bustTerminal25=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♥'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'10',s:'♦'},{r:'10',s:'♣'},{r:'5',s:'♠'}],bet:2,done:true,fromSplit:true}
];
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const bustENHC22=E.recommendTableComposition(bustTerminal22,0,'6',bustTerminalShoe,'france');
const bustENHC25=E.recommendTableComposition(bustTerminal25,0,'6',bustTerminalShoe,'france');
assert.ok(Math.abs(bustENHC22.values.stand-bustENHC25.values.stand)<1e-12,'ENHC settlement depends on bust status, not the exact busted total');
const bustHole22=E.recommendHoleCardTableComposition(bustTerminal22,0,'6',bustTerminalShoe,{r:'3',s:'♥'},'usS17');
const bustHole25=E.recommendHoleCardTableComposition(bustTerminal25,0,'6',bustTerminalShoe,{r:'3',s:'♥'},'usS17');
assert.ok(Math.abs(bustHole22.values.stand-bustHole25.values.stand)<1e-12,'Hole-card settlement depends on bust status, not the exact busted total');
console.log('Terminal bust-state canonicalization tests passed.');

// Ten-valued ranks are interchangeable only after player decisions have
// ended. Verify that dealer-only terminal EV is invariant when the physical
// rank labels 10/J/Q/K are substituted, including the latent hole card.
const tenRankShoe = ['2','4','7','8','9','10','J','Q','K'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const tenRankHands = [
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♥'}],bet:1,done:true,fromSplit:true},
  {cards:[{r:'9',s:'♦'},{r:'7',s:'♣'}],bet:2,done:true,fromSplit:true}
];
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const tenRankENHCBase=E.recommendTableComposition(tenRankHands,0,'6',tenRankShoe,'france');
assert.equal(tenRankENHCBase.source,'table-split-composition');
for(const replacement of ['10','J','Q','K']){
  const substituted=tenRankShoe.map((card,index)=>index===5?{...card,r:replacement}:card);
  const actual=E.recommendTableComposition(tenRankHands,0,'6',substituted,'france');
  assert.equal(actual.source,'table-split-composition');
  assert.ok(Math.abs(actual.values.stand-tenRankENHCBase.values.stand)<1e-12,'ENHC terminal dealer EV must depend on ten-card value, not its rank label '+replacement);
}
const tenRankHoleBase=E.recommendHoleCardTableComposition(tenRankHands,0,'6',tenRankShoe,{r:'10',s:'♠'},'usS17');
assert.equal(tenRankHoleBase.source,'table-split-composition');
for(const replacement of ['10','J','Q','K']){
  const actual=E.recommendHoleCardTableComposition(tenRankHands,0,'6',tenRankShoe,{r:replacement,s:'♠'},'usS17');
  assert.equal(actual.source,'table-split-composition');
  assert.ok(Math.abs(actual.values.stand-tenRankHoleBase.values.stand)<1e-12,'Hole-card terminal dealer EV must depend on ten-card value, not hidden rank label '+replacement);
}
console.log('Terminal dealer ten-value rank-equivalence tests passed.');
const enhcSplitPair=[{r:'2',s:'♠'},{r:'2',s:'♥'}];
const enhcSplitShoe=['2','3','4','5','6','7','8','9','10'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const enhcSplitReference=physicalSplitReferenceStats(enhcSplitPair,'A',enhcSplitShoe,'any-two',true,4);
const enhcSplitActual=E.recommendComposition(enhcSplitPair,'A',enhcSplitShoe,'france');
assert.equal(enhcSplitActual.action,'split','The finite-shoe 2,2 vs A case selects the exact split policy');
assert.ok(Math.abs(enhcSplitActual.values.split-enhcSplitReference.ev)<1e-10,'ENHC split EV must match independent physical-card enumeration');
assert.ok(Math.abs(enhcSplitActual.insuranceProbability-enhcSplitReference.insuranceProbability)<1e-10,'ENHC split insurance probability must match independent physical-card enumeration');

console.log('ENHC split insurance physical-reference test passed.');

// The compact seven-outcome dealer vector is valid once at least six
// cards remain. In the worst case (Ace upcard and six aces), the dealer can
// exhaust the shoe at soft 17, which is still represented by the compact
// vector; every other six-card composition reaches 17 or busts no later.
// Compare both the six-card boundary and the older twelve-card case against
// independent physical-card split recursion.
const compactDealerPair=[{r:'8',s:'♠'},{r:'8',s:'♥'}];
const compactDealerShoe=Array.from({length:14},(_,i)=>({r:'10',s:['♣','♦','♥','♠'][i%4]}));
E.setMaxSplitHands(2);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const compactDealerReference=physicalSplitReferenceStats(compactDealerPair,'6',compactDealerShoe,'any-two',true,2);
const compactDealerActual=E.recommendComposition(compactDealerPair,'6',compactDealerShoe,'france');
assert.equal(compactDealerActual.source,'split-composition','The compact dealer outcome path must finish on a 14-card finite shoe');
assert.ok(Math.abs(compactDealerActual.values.split-compactDealerReference.ev)<1e-10,'Compact dealer outcomes must match independent physical-card split EV');
assert.ok(Math.abs((compactDealerActual.insuranceProbability??0)-compactDealerReference.insuranceProbability)<1e-10,'Compact dealer outcomes must preserve exact insurance probability');
const sixCardBoundaryShoe=Array.from({length:8},(_,i)=>({r:'A',s:['♣','♦','♥','♠'][i%4]}));
const sixCardBoundaryPair=[{r:'10',s:'♠'},{r:'10',s:'♥'}];
const sixCardBoundaryReference=physicalSplitReferenceStats(sixCardBoundaryPair,'A',sixCardBoundaryShoe,'any-two',true,2);
const sixCardBoundaryActual=E.recommendComposition(sixCardBoundaryPair,'A',sixCardBoundaryShoe,'france');
assert.equal(sixCardBoundaryActual.source,'split-composition','The six-card compact boundary must complete exactly');
assert.ok(Math.abs(sixCardBoundaryActual.values.split-sixCardBoundaryReference.ev)<1e-10,'Six-card compact boundary must match physical-card enumeration');
E.setMaxSplitHands(4);
console.log('Compact ENHC dealer distribution matches physical-card enumeration at six- and fourteen-card boundaries.');



// Finite-shoe ENHC split-ace insurance regression: after two one-card split
// hands are dealt from {2, 10, J, Q}, the next dealer card is ten-valued with
// probability 3/4. The split EV itself is checked against physical-card recursion.
const enhcAceInsuranceShoe=['2','10','J','Q'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i]}));
const enhcAceInsurancePair=[{r:'A',s:'♠'},{r:'A',s:'♥'}];
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');E.setSplitAcesOneCard(true);E.setResplitAces(false);
const enhcAceInsuranceActual=E.recommendComposition(enhcAceInsurancePair,'A',enhcAceInsuranceShoe,'france');
const enhcAceInsuranceSplitEV=physicalAceSplitReference(enhcAceInsurancePair,'A',enhcAceInsuranceShoe,{oneCard:true,resplit:false,maxHands:4});
assert.equal(enhcAceInsuranceActual.source,'split-composition','ENHC split-ace EV must be evaluated alongside the policy probability');
assert.ok(Math.abs(enhcAceInsuranceActual.values.split-enhcAceInsuranceSplitEV)<1e-10,'ENHC split-ace EV must match independent physical-card enumeration');
assert.ok(Math.abs(enhcAceInsuranceActual.insuranceProbability-0.75)<1e-12,'ENHC split-ace policy must propagate the exact 3/4 dealer-natural probability');
console.log('ENHC split-ace insurance 3/4 finite-shoe regression passed.');


// Metamorphic checks: exact composition EV must depend on the physical rank
// multiset, not the order in which cards happen to be stored or their suits.
function assertSameComposition(actual, expected, label) {
  assert.equal(actual?.source, expected?.source, label + ': solver source');
  assert.equal(actual?.action, expected?.action, label + ': optimal action');
  for (const key of ['stand','hit','double','split','surrender']) {
    const a=actual?.values?.[key], b=expected?.values?.[key];
    if (a===undefined || a===null || b===undefined || b===null) assert.equal(a,b,label+': '+key+' availability');
    else assert.ok(Math.abs(a-b)<1e-12,label+': '+key+' changed under a permutation ('+a+' vs '+b+')');
  }
}
const permutation = cards => cards.slice().reverse();
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
E.setSplitAcesOneCard(true);E.setResplitAces(false);E.setBlackjackPayout(1.5);E.setSurrender(false);
const metamorphicENHCHand=[{r:'10',s:'♠'},{r:'6',s:'♦'}];
const metamorphicENHCShoe=['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map((r,i)=>({r,s:['♥','♦','♣','♠'][i%4]}));
const metamorphicENHC=E.recommendComposition(metamorphicENHCHand,'10',metamorphicENHCShoe,'france');
assertSameComposition(E.recommendComposition(permutation(metamorphicENHCHand),'10',permutation(metamorphicENHCShoe),'france'),metamorphicENHC,'ENHC composition permutation');
const metamorphicHoleHand=[{r:'10',s:'♠'},{r:'6',s:'♦'}];
const metamorphicHoleShoe=['2','3','4','5','6','7','8','9','10','J','Q','K','A'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const metamorphicHole=E.recommendComposition(metamorphicHoleHand,'10',metamorphicHoleShoe,'usS17',false,{r:'5',s:'♥'});
assertSameComposition(E.recommendComposition(permutation(metamorphicHoleHand),'10',permutation(metamorphicHoleShoe),'usS17',false,{r:'5',s:'♥'}),metamorphicHole,'US hole-card composition permutation');
const metamorphicSplitHand=[{r:'8',s:'♠'},{r:'8',s:'♥'}];
const metamorphicSplitShoe=['2','3','4','5','6','7','8','9','10','A'].map((r,i)=>({r,s:['♣','♦','♣','♥'][i%4]}));
const metamorphicSplit=E.recommendComposition(metamorphicSplitHand,'6',metamorphicSplitShoe,'france');
assert.equal(metamorphicSplit.source,'split-composition','Finite-shoe split permutation fixture must complete exactly');
assertSameComposition(E.recommendComposition(permutation(metamorphicSplitHand),'6',permutation(metamorphicSplitShoe),'france'),metamorphicSplit,'ENHC split permutation');

console.log('Exact ENHC, hole-card and split EVs are invariant to shoe/hand order.');

// Untouched future hands may be canonicalized only when none can still use a
// shared split slot. With no pending pair, swapping their labels must preserve
// the exact action values under an independent physical-card enumeration.
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const safeOrderHands=[
  {cards:[{r:'10',s:'♠'},{r:'6',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'8',s:'♥'},{r:'10',s:'♣'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'9',s:'♦'},{r:'7',s:'♠'}],bet:1,done:false,fromSplit:true}
];
const safeOrderShoe=['2','3','4','5','6','7','8','9','10','A'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const safeOrderExpected=physicalLiveTableActionReference(safeOrderHands,0,safeOrderShoe,'6','any-two',true,4);
const safeOrderActual=E.recommendTableComposition(safeOrderHands,0,'6',safeOrderShoe,'france');
const safeOrderVariant=[safeOrderHands[0],safeOrderHands[2],safeOrderHands[1]];
const safeOrderVariantExpected=physicalLiveTableActionReference(safeOrderVariant,0,safeOrderShoe,'6','any-two',true,4);
const safeOrderVariantActual=E.recommendTableComposition(safeOrderVariant,0,'6',safeOrderShoe,'france');
for(const action of ['stand','hit','double','split']){
  if(safeOrderExpected[action]!==null)assert.ok(Math.abs(safeOrderActual.values[action]-safeOrderExpected[action])<1e-10,'Safe-order '+action+' must match physical reference');
  if(safeOrderVariantExpected[action]!==null)assert.ok(Math.abs(safeOrderVariantActual.values[action]-safeOrderVariantExpected[action])<1e-10,'Permuted safe-order '+action+' must match physical reference');
  if(safeOrderExpected[action]!==null)assert.ok(Math.abs(safeOrderVariantActual.values[action]-safeOrderActual.values[action])<1e-10,'Future-hand order is irrelevant without pending resplits for '+action);
}
console.log('Future-hand canonicalization is restricted to states without pending resplit competition.');



// Live-table metamorphic checks: permuting the shoe and moving the active
// hand to the corresponding index must not change exact joint table EV.
const reverseHands=hands=>hands.slice().reverse().map(h=>({...h,cards:h.cards.slice()}));
const reversedHoleAceHands=reverseHands(liveHoleAceHands);
for(const profile of ['usS17','usH17']){
  const forward=E.recommendHoleCardTableComposition(liveHoleAceHands,1,'A',liveHoleAceShoe,liveHoleAceHidden,profile);
  const reversed=E.recommendHoleCardTableComposition(reversedHoleAceHands,0,'A',permutation(liveHoleAceShoe),liveHoleAceHidden,profile);
  assertSameComposition(reversed,forward,profile+': live hole-card table order invariance');
}
const forwardEnhcTable=E.recommendTableComposition(liveHoleTenHands,1,'6',liveHoleTenShoe,'france');
const reversedEnhcTable=E.recommendTableComposition(reverseHands(liveHoleTenHands),0,'6',permutation(liveHoleTenShoe),'france');
assertSameComposition(reversedEnhcTable,forwardEnhcTable,'ENHC live table order invariance');
console.log('Exact live-table EV is invariant to shoe and hand ordering.');


// Live-table EV must also ignore suit labels and preserve ten-value rank
// equivalence, including the hidden card in hole-card/peek calculations.
const suitCycle={'♠':'♥','♥':'♦','♦':'♣','♣':'♠'};
const tenRankCycle={'10':'J','J':'Q','Q':'K','K':'10'};
const transformTable=hands=>hands.map(hand=>({...hand,cards:hand.cards.map(card=>({...card,s:suitCycle[card.s]}))}));
const transformShoe=cards=>cards.map(card=>({...card,s:suitCycle[card.s]}));
const cycleTenCard=card=>({...card,r:tenRankCycle[card.r]||card.r});
const cycleTenTable=hands=>hands.map(hand=>({...hand,cards:hand.cards.map(cycleTenCard)}));
const cycleTenShoe=cards=>cards.map(cycleTenCard);

const holeTableBase=E.recommendHoleCardTableComposition(liveHoleTenHands,1,'6',liveHoleTenShoe,liveHoleTenHidden,'usS17');
const holeTableSuits=E.recommendHoleCardTableComposition(transformTable(liveHoleTenHands),1,'6',transformShoe(liveHoleTenShoe),{...liveHoleTenHidden,s:suitCycle[liveHoleTenHidden.s]},'usS17');
assertSameComposition(holeTableSuits,holeTableBase,'Hole-card live-table suit invariance');
const holeTableTenRanks=E.recommendHoleCardTableComposition(cycleTenTable(liveHoleTenHands),1,'6',cycleTenShoe(liveHoleTenShoe),cycleTenCard(liveHoleTenHidden),'usS17');
assertSameComposition(holeTableTenRanks,holeTableBase,'Hole-card live-table ten-rank equivalence');
const holeDealerTen=E.recommendHoleCardTableComposition(liveHoleTenHands,1,'10',liveHoleTenShoe,liveHoleTenHidden,'usS17');
const holeDealerKing=E.recommendHoleCardTableComposition(liveHoleTenHands,1,'K',liveHoleTenShoe,liveHoleTenHidden,'usS17');
assertSameComposition(holeDealerKing,holeDealerTen,'Hole-card live-table dealer ten-rank equivalence');

const enhcTableBase=E.recommendTableComposition(liveHoleTenHands,1,'6',liveHoleTenShoe,'france');
const enhcTableSuits=E.recommendTableComposition(transformTable(liveHoleTenHands),1,'6',transformShoe(liveHoleTenShoe),'france');
assertSameComposition(enhcTableSuits,enhcTableBase,'ENHC live-table suit invariance');
const enhcTableTenRanks=E.recommendTableComposition(cycleTenTable(liveHoleTenHands),1,'6',cycleTenShoe(liveHoleTenShoe),'france');
assertSameComposition(enhcTableTenRanks,enhcTableBase,'ENHC live-table ten-rank equivalence');
const enhcDealerTen=E.recommendTableComposition(liveHoleTenHands,1,'10',liveHoleTenShoe,'france');
const enhcDealerKing=E.recommendTableComposition(liveHoleTenHands,1,'K',liveHoleTenShoe,'france');
assertSameComposition(enhcDealerKing,enhcDealerTen,'ENHC live-table dealer ten-rank equivalence');
console.log('Live-table EV is invariant to suits and ten-value rank substitutions.');


// A future hand that is already terminal contributes only its final total and
// wager to settlement. Its card count, soft status, pair marker and lock flag
// must not fragment the memo key; hand order itself remains unchanged.
const terminalFutureShoe=['2','3','4','7'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i%4]}));
const terminalFutureBase=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'10',s:'♣'}],bet:2,done:true,fromSplit:true}
];
const terminalFutureVariant=[
  {cards:[{r:'8',s:'♥'},{r:'8',s:'♣'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'A',s:'♥'},{r:'9',s:'♣'}],bet:2,done:true,fromSplit:true}
];
E.setMaxSplitHands(4);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const terminalFutureExpected=physicalLiveTableActionReference(terminalFutureBase,0,terminalFutureShoe,'6','any-two',true,4);
const terminalFutureActual=E.recommendTableComposition(terminalFutureBase,0,'6',terminalFutureShoe,'france');
const terminalFutureEquivalent=E.recommendTableComposition(terminalFutureVariant,0,'6',terminalFutureShoe,'france');
assert.equal(terminalFutureActual.source,'table-split-composition','Terminal future-hand ENHC state must be solved');
assertSameComposition(terminalFutureEquivalent,terminalFutureActual,'ENHC terminal future-hand representation');
for(const action of ['stand','hit','double','split'])if(terminalFutureExpected[action]!==null)assert.ok(Math.abs(terminalFutureActual.values[action]-terminalFutureExpected[action])<1e-10,'ENHC terminal future-hand '+action+' EV must match physical reference');

const terminalFutureHidden={r:'5',s:'♠'};
const terminalFutureOptions={oneCard:false,resplit:false,maxHands:4,das:true,doubleMode:'any-two',soft17:'stand'};
const terminalFutureHoleStood=terminalFutureBase.map((hand,index)=>index===0?{...hand,done:true}:hand);
const terminalFutureHoleExpectedStand=physicalHoleTableReference(terminalFutureHoleStood,1,'6',terminalFutureShoe,terminalFutureHidden,terminalFutureOptions);
const terminalFutureHoleActual=E.recommendHoleCardTableComposition(terminalFutureBase,0,'6',terminalFutureShoe,terminalFutureHidden,'usS17');
const terminalFutureHoleEquivalent=E.recommendHoleCardTableComposition(terminalFutureVariant,0,'6',terminalFutureShoe,terminalFutureHidden,'usS17');
assert.equal(terminalFutureHoleActual.source,'table-split-composition','Terminal future-hand hole-card state must be solved');
assertSameComposition(terminalFutureHoleEquivalent,terminalFutureHoleActual,'Hole-card terminal future-hand representation');
assert.ok(Math.abs(terminalFutureHoleActual.values.stand-terminalFutureHoleExpectedStand)<1e-10,'Hole-card terminal future-hand stand EV must match physical reference');


// A pair marker has no decision value once the split-hand limit is reached:
// the hand may still hit, stand or double, but it can no longer re-split.
const noResplitShoe=['2','3','4','7'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i]}));
const noResplitENHCBase=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'8',s:'♥'},{r:'8',s:'♣'}],bet:1,done:false,fromSplit:true}
];
const noResplitENHCVariant=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'6',s:'♣'}],bet:1,done:false,fromSplit:true}
];
E.setMaxSplitHands(2);E.setDoubleAfterSplit(true);E.setDoubleMode('any-two');
const noResplitENHCExpected=physicalLiveTableActionReference(noResplitENHCBase,0,noResplitShoe,'6','any-two',true,2);
const noResplitENHCActual=E.recommendTableComposition(noResplitENHCBase,0,'6',noResplitShoe,'france');
const noResplitENHCEquivalent=E.recommendTableComposition(noResplitENHCVariant,0,'6',noResplitShoe,'france');
assert.equal(noResplitENHCActual.source,'table-split-composition','ENHC table at its split-hand cap must remain solvable');
assertSameComposition(noResplitENHCEquivalent,noResplitENHCActual,'ENHC pair marker when re-split is impossible');
for(const action of ['stand','hit','double','split'])if(noResplitENHCExpected[action]!==null)assert.ok(Math.abs(noResplitENHCActual.values[action]-noResplitENHCExpected[action])<1e-10,'ENHC no-resplit '+action+' EV must match physical reference');

const noResplitHoleBase=[
  {cards:[{r:'10',s:'♠'},{r:'6',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'8',s:'♥'},{r:'8',s:'♣'}],bet:1,done:false,fromSplit:true}
];
const noResplitHoleVariant=[
  {cards:[{r:'10',s:'♠'},{r:'6',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'6',s:'♣'}],bet:1,done:false,fromSplit:true}
];
const noResplitHoleHidden={r:'5',s:'♠'};
const noResplitHoleOptions={oneCard:false,resplit:false,maxHands:2,das:true,doubleMode:'any-two',soft17:'stand'};
const noResplitHoleActual=E.recommendHoleCardTableComposition(noResplitHoleBase,0,'6',noResplitShoe,noResplitHoleHidden,'usS17');
const noResplitHoleEquivalent=E.recommendHoleCardTableComposition(noResplitHoleVariant,0,'6',noResplitShoe,noResplitHoleHidden,'usS17');
assert.equal(noResplitHoleActual.source,'table-split-composition','Hole-card table at its split-hand cap must remain solvable');
assertSameComposition(noResplitHoleEquivalent,noResplitHoleActual,'Hole-card pair marker when re-split is impossible');


// A two-card hand's card count is irrelevant when it cannot double and it is
// not eligible to re-split. It is then equivalent to a three-card hand with
// the same total, soft status, wager and remaining shoe.
const countCompressionShoe=['2','4','7','9'].map((r,i)=>({r,s:['♣','♦','♥','♠'][i]}));
const countCompressionENHCBase=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'6',s:'♣'}],bet:1,done:false,fromSplit:true}
];
const countCompressionENHCVariant=[
  {cards:[{r:'8',s:'♠'},{r:'8',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'3',s:'♣'},{r:'3',s:'♦'}],bet:1,done:false,fromSplit:true}
];
E.setMaxSplitHands(2);E.setDoubleAfterSplit(true);E.setDoubleMode('hard-9-11');
const countCompressionENHCExpected=physicalLiveTableActionReference(countCompressionENHCBase,0,countCompressionShoe,'6','hard-9-11',true,2);
const countCompressionENHCActual=E.recommendTableComposition(countCompressionENHCBase,0,'6',countCompressionShoe,'france');
const countCompressionENHCEquivalent=E.recommendTableComposition(countCompressionENHCVariant,0,'6',countCompressionShoe,'france');
assert.equal(countCompressionENHCActual.source,'table-split-composition','ENHC count-compression fixture must be solved');
assertSameComposition(countCompressionENHCEquivalent,countCompressionENHCActual,'ENHC hand count without double or resplit');
for(const action of ['stand','hit','double','split'])if(countCompressionENHCExpected[action]!==null)assert.ok(Math.abs(countCompressionENHCActual.values[action]-countCompressionENHCExpected[action])<1e-10,'ENHC count-compression '+action+' EV must match physical reference');

const countCompressionHoleBase=[
  {cards:[{r:'10',s:'♠'},{r:'6',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'6',s:'♣'}],bet:1,done:false,fromSplit:true}
];
const countCompressionHoleVariant=[
  {cards:[{r:'10',s:'♠'},{r:'6',s:'♦'}],bet:1,done:false,fromSplit:true},
  {cards:[{r:'10',s:'♥'},{r:'3',s:'♣'},{r:'3',s:'♦'}],bet:1,done:false,fromSplit:true}
];
const countCompressionHidden={r:'5',s:'♠'};
const countCompressionOptions={oneCard:false,resplit:false,maxHands:2,das:true,doubleMode:'hard-9-11',soft17:'stand'};
const countCompressionHoleExpected=physicalHoleTableReference(countCompressionHoleBase,0,'6',countCompressionShoe,countCompressionHidden,countCompressionOptions);
const countCompressionHoleActual=E.recommendHoleCardTableComposition(countCompressionHoleBase,0,'6',countCompressionShoe,countCompressionHidden,'usS17');
const countCompressionHoleEquivalent=E.recommendHoleCardTableComposition(countCompressionHoleVariant,0,'6',countCompressionShoe,countCompressionHidden,'usS17');
assert.equal(countCompressionHoleActual.source,'table-split-composition','Hole-card count-compression fixture must be solved');
assertSameComposition(countCompressionHoleEquivalent,countCompressionHoleActual,'Hole-card hand count without double or resplit');
assert.ok(Math.abs(countCompressionHoleActual.values[countCompressionHoleActual.action]-countCompressionHoleExpected)<1e-10,'Hole-card count-compression optimal EV must match physical reference');
