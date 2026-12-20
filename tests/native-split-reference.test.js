const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const E=require('../engine.js');

E.setMaxSplitHands(2);
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');

const ranks=['2','3','4','5','6','7','8','9','10','A'];
const shoe=ranks.map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]}));
const hand=[{r:'8',s:'♠'},{r:'8',s:'♥'}];
const js=E.recommendComposition(hand,'6',shoe,'france');
assert.equal(js.source,'split-composition','JS reference must solve the small-shoe split exactly');

const remainingCounts=[1,1,1,1,1,1,1,1,1,1]; // A,2,...,9,10
const args=['0','8','6','2','1','1','0','0','1','2','11',...remainingCounts.map(String)];
const native=JSON.parse(execFileSync('/tmp/split-solver-native',args,{encoding:'utf8'}));
assert.ok(Number.isFinite(native.ev),'Native split EV must be finite');
assert.ok(Math.abs(native.ev-js.values.split)<1e-10,
  'Native split EV must match the JS exact solver: '+native.ev+' vs '+js.values.split);
console.log('Native split solver matches JS exact small-shoe EV:',native.ev);
