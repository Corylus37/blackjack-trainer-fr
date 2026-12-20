const assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const E = require('../engine.js');

E.setMaxSplitHands(4);
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');
E.setSplitAcesOneCard(true);
E.setResplitAces(false);
E.setBlackjackPayout(1.5);
E.setSurrender(false);

const suits=['♠','♥','♦','♣'];
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const shoe=[];
for(let deck=0;deck<6;deck++)for(const r of ranks)for(const s of suits)shoe.push({r,s});
for(const [r,s] of [['8','♠'],['8','♥'],['6','♦']]){
  const index=shoe.findIndex(card=>card.r===r&&card.s===s);
  assert.notEqual(index,-1,'known initial card must exist in the full shoe');
  shoe.splice(index,1);
}
const hand=[{r:'8',s:'♠'},{r:'8',s:'♥'}];
const start=performance.now();
const advice=E.recommendComposition(hand,'6',shoe,'france');
const elapsedMs=performance.now()-start;
if(advice.source==='split-cap'){
  assert.equal(advice.values,undefined,'state-cap fallback must never expose partial EV');
}else if(advice.source==='split-composition'){
  assert.ok(Number.isFinite(advice.values?.split),'completed exact split result must include a finite EV');
}else{
  throw new Error('Unexpected full-shoe split source: '+advice.source);
}
console.log(JSON.stringify({source:advice.source,action:advice.action,elapsedMs:Number(elapsedMs.toFixed(2)),hasValues:!!advice.values,splitEV:advice.values?.split}));
