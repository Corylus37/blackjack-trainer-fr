const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const E=require('../engine.js');

E.setMaxSplitHands(2);
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');

const suits=['♠','♥','♦','♣'];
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

E.setMaxSplitHands(2);
const sixDeckCounts=Array(10).fill(24);sixDeckCounts[9]=96;
sixDeckCounts[7]-=2;sixDeckCounts[5]--;
const sixDeckShoe=[];
const valueRanks=['A','2','3','4','5','6','7','8','9','10'];
let suitIndex=0;
for(let i=0;i<10;i++)for(let n=0;n<sixDeckCounts[i];n++)sixDeckShoe.push({r:valueRanks[i],s:['♠','♥','♦','♣'][suitIndex++%4]});
const sixDeckJs=E.recommendComposition(hand,'6',sixDeckShoe,'france');
assert.equal(sixDeckJs.source,'split-composition','JS two-hand six-deck split must be exact');
const sixDeckArgs=['0','8','6','2','1','1','0','0','1','2','11',...sixDeckCounts.map(String)];
const sixDeckNative=JSON.parse(execFileSync('/tmp/split-solver-native',sixDeckArgs,{encoding:'utf8'}));
assert.ok(Math.abs(sixDeckNative.ev-sixDeckJs.values.split)<1e-10,
  'Native split EV must match JS exact six-deck two-hand EV: '+sixDeckNative.ev+' vs '+sixDeckJs.values.split);

console.log('Native split solver matches JS exact six-deck two-hand EV:',sixDeckNative.ev);

// Eight decks exercise the full 128-card ten-value counter in the packed
// 64-bit shoe key. The key must remain collision-free at this boundary.
const eightDeckCounts=Array(10).fill(32);eightDeckCounts[9]=128;
eightDeckCounts[7]-=2;eightDeckCounts[5]--;
const eightDeckShoe=[];
suitIndex=0;
for(let i=0;i<10;i++)for(let n=0;n<eightDeckCounts[i];n++)eightDeckShoe.push({r:valueRanks[i],s:suits[suitIndex++%4]});
const eightDeckJs=E.recommendComposition(hand,'6',eightDeckShoe,'france');
assert.equal(eightDeckJs.source,'split-composition','JS eight-deck two-hand split must be exact');
const eightDeckArgs=['0','8','6','2','1','1','0','0','1','2','11',...eightDeckCounts.map(String)];
const eightDeckNative=JSON.parse(execFileSync('/tmp/split-solver-native',eightDeckArgs,{encoding:'utf8'}));
assert.ok(Math.abs(eightDeckNative.ev-eightDeckJs.values.split)<1e-10,
  'Native split EV must match JS exact eight-deck two-hand EV: '+eightDeckNative.ev+' vs '+eightDeckJs.values.split);

console.log('Native split solver matches JS exact eight-deck two-hand EV:',eightDeckNative.ev);

// A full shoe with an Ace up-card exercises the compact natural outcome and
// the propagated exact insurance probability.
E.setMaxSplitHands(2);
const sixDeckAceCounts=Array(10).fill(24);sixDeckAceCounts[9]=96;
sixDeckAceCounts[0]--;sixDeckAceCounts[7]-=2;
const sixDeckAceShoe=[];
suitIndex=0;
for(let i=0;i<10;i++)for(let n=0;n<sixDeckAceCounts[i];n++)sixDeckAceShoe.push({r:valueRanks[i],s:suits[suitIndex++%4]});
const sixDeckAceJs=E.recommendComposition(hand,'A',sixDeckAceShoe,'france');
assert.equal(sixDeckAceJs.source,'split-composition','JS six-deck Ace-up split must be exact');
const sixDeckAceArgs=['0','8','1','2','1','1','0','0','1','2','11',...sixDeckAceCounts.map(String)];
const sixDeckAceNative=JSON.parse(execFileSync('/tmp/split-solver-native',sixDeckAceArgs,{encoding:'utf8'}));
assert.ok(Math.abs(sixDeckAceNative.ev-sixDeckAceJs.values.split)<1e-10,
  'Native Ace-up split EV must match JS exact result: '+sixDeckAceNative.ev+' vs '+sixDeckAceJs.values.split);
assert.ok(Math.abs(sixDeckAceNative.insuranceProbability-sixDeckAceJs.insuranceProbability)<1e-10,
  'Native compact dealer memo must preserve exact insurance probability: '+sixDeckAceNative.insuranceProbability+' vs '+sixDeckAceJs.insuranceProbability);
console.log('Native compact dealer memo matches exact Ace-up insurance probability:',sixDeckAceNative.insuranceProbability);



E.setMaxSplitHands(3);
E.setResplitAces(true);
const aceRanks=['A','A','A','2','3','4','5','6','7','8','9','10'];
const aceShoe=aceRanks.map((r,i)=>({r,s:['♠','♥','♦','♣'][i%4]}));
const aceHand=[{r:'A',s:'♠'},{r:'A',s:'♥'}];
const aceJs=E.recommendComposition(aceHand,'6',aceShoe,'france');
assert.equal(aceJs.source,'split-composition','JS resplit-ace fixture must solve exactly');
const aceCounts=[3,1,1,1,1,1,1,1,1,1];
const aceArgs=['0','1','6','3','1','1','1','0','1','2','11',...aceCounts.map(String)];
const aceNative=JSON.parse(execFileSync('/tmp/split-solver-native',aceArgs,{encoding:'utf8'}));
assert.ok(Math.abs(aceNative.ev-aceJs.values.split)<1e-10,
  'Native resplit-ace EV must match JS exact result: '+aceNative.ev+' vs '+aceJs.values.split);

console.log('Native solver matches JS exact resplit-ace regression:',aceNative.ev);

E.setMaxSplitHands(3);
E.setResplitAces(true);
E.setSplitAcesOneCard(false);
const unlockedAceJs=E.recommendComposition(aceHand,'6',aceShoe,'france');
assert.equal(unlockedAceJs.source,'split-composition','JS unlocked split-ace fixture must solve exactly');
const unlockedAceArgs=['0','1','6','3','1','0','1','0','1','2','11',...aceCounts.map(String)];
const unlockedAceNative=JSON.parse(execFileSync('/tmp/split-solver-native',unlockedAceArgs,{encoding:'utf8'}));
assert.ok(Math.abs(unlockedAceNative.ev-unlockedAceJs.values.split)<1e-10,
  'Native unlocked split-ace EV must match JS exact result: '+unlockedAceNative.ev+' vs '+unlockedAceJs.values.split);
console.log('Native solver matches JS unlocked split-ace regression:',unlockedAceNative.ev);
E.setSplitAcesOneCard(true);

// A non-Ace replacement can recreate the original pair and consume another
// split slot. The memo key must retain that pending pair marker even when a
// different allocation of the same aggregate draw counts produces the same
// hand total on another pending hand.
E.setMaxSplitHands(3);
E.setResplitAces(false);
E.setDoubleMode('any-two');
const nonAceCounts=[1,1,1,1,1,1,1,2,1,1];
const nonAceShoe=[];
for(let i=0;i<nonAceCounts.length;i++)for(let n=0;n<nonAceCounts[i];n++)
  nonAceShoe.push({r:valueRanks[i],s:suits[(i+n)%4]});
const nonAceJs=E.recommendComposition(hand,'6',nonAceShoe,'france');
assert.equal(nonAceJs.source,'split-composition','JS non-Ace re-split fixture must solve exactly');
const nonAceArgs=['0','8','6','3','1','1','0','0','1','2','11',...nonAceCounts.map(String)];
const nonAceNative=JSON.parse(execFileSync('/tmp/split-solver-native',nonAceArgs,{encoding:'utf8'}));
assert.ok(Math.abs(nonAceNative.ev-nonAceJs.values.split)<1e-10,
  'Native non-Ace re-split EV must match JS exact result: '+nonAceNative.ev+' vs '+nonAceJs.values.split);

console.log('Native solver matches JS exact non-Ace re-split regression:',nonAceNative.ev);

// Three-hand split reference fixture: changing the order of untouched future
// hands is not valid because draws from an earlier hand are observed before
// decisions on later hands. This exact small-shoe case guards that ordering.
E.setMaxSplitHands(3);
E.setResplitAces(false);
const orderedRanks=['8','10','2','3','4','5','6'];
const orderedShoe=orderedRanks.map((r,i)=>({r,s:suits[i%4]}));
const orderedJs=E.recommendComposition(hand,'6',orderedShoe,'france');
assert.equal(orderedJs.source,'split-composition','JS ordered three-hand fixture must solve exactly');
const orderedCounts=[0,1,1,1,1,1,0,1,0,1];
const orderedArgs=['0','8','6','3','1','1','0','0','1','2','11',...orderedCounts.map(String)];
const orderedNative=JSON.parse(execFileSync('/tmp/split-solver-native',orderedArgs,{encoding:'utf8'}));
assert.ok(Math.abs(orderedNative.ev-orderedJs.values.split)<1e-10,
  'Native ordered three-hand split EV must match JS exact result: '+orderedNative.ev+' vs '+orderedJs.values.split);

console.log('Native solver matches JS sequential three-hand regression:',orderedNative.ev);

// Four-hand finite-shoe fixture with two additional eights available for
// re-splitting. This independently checks the native four-hand transition
// ordering and exact EV against the JavaScript composition solver.
E.setMaxSplitHands(4);
E.setResplitAces(false);
E.setDoubleAfterSplit(true);
E.setDoubleMode('any-two');
const fourHandCounts=[0,1,1,1,1,1,0,2,0,0]; // A,2,...,9,10
const fourHandShoe=[];
for(let i=0;i<fourHandCounts.length;i++)for(let n=0;n<fourHandCounts[i];n++)
  fourHandShoe.push({r:valueRanks[i],s:suits[(i+n)%4]});
const fourHandJs=E.recommendComposition(hand,'6',fourHandShoe,'france');
assert.equal(fourHandJs.source,'split-composition','JS four-hand finite-shoe split must solve exactly');
const fourHandArgs=['0','8','6','4','1','1','0','0','1','2','11',...fourHandCounts.map(String)];
const fourHandNative=JSON.parse(execFileSync('/tmp/split-solver-native',fourHandArgs,{encoding:'utf8'}));
assert.ok(Math.abs(fourHandNative.ev-fourHandJs.values.split)<1e-10,
  'Native four-hand split EV must match JS exact result: '+fourHandNative.ev+' vs '+fourHandJs.values.split);
console.log('Native solver matches JS exact finite-shoe four-hand regression:',fourHandNative.ev);

// Root replacement-card branches are independent chance outcomes. Their
// probability-weighted contributions must sum to the unsplit exact result.
let fourHandBranchEv=0,fourHandBranchInsurance=0,branchCount=0;
const orderedBranchResults=new Map();
for(let first=0;first<10;first++) if(fourHandCounts[first]>0) {
  for(let second=0;second<10;second++) if(fourHandCounts[second]-(first===second?1:0)>0) {
    const branchArgs=[...fourHandArgs,String(first),String(second)];
    const branch=JSON.parse(execFileSync('/tmp/split-solver-native',branchArgs,{encoding:'utf8'}));
    orderedBranchResults.set(`${first},${second}`,branch);
    fourHandBranchEv+=branch.ev;
    fourHandBranchInsurance+=branch.insuranceProbability;
    branchCount++;
  }
}
assert.ok(branchCount>0,'Root branch decomposition must execute at least one branch');
// Physical draws are ordered: the first replacement hand is played before
// the second, so it can consume cards that would otherwise be available to
// the second hand. Swapping the two root replacement ranks is not a symmetry.
const rankOneThenTwo=orderedBranchResults.get('1,2');
const rankTwoThenOne=orderedBranchResults.get('2,1');
assert.ok(rankOneThenTwo&&rankTwoThenOne,'Both ordered 1/2 root branches must exist');
assert.ok(Math.abs(rankOneThenTwo.ev-rankTwoThenOne.ev)>1e-10,
  'Sequential finite-shoe play must preserve the observable 1/2 versus 2/1 branch difference');
assert.ok(Math.abs(fourHandBranchEv-fourHandNative.ev)<1e-10,
  'Probability-weighted root branch EVs must sum to full exact EV: '+fourHandBranchEv+' vs '+fourHandNative.ev);
assert.ok(Math.abs(fourHandBranchInsurance-fourHandNative.insuranceProbability)<1e-10,
  'Root branch insurance probabilities must sum to full exact result');
console.log('Native four-hand root decomposition matches exact EV across',branchCount,'physical-card branches:',fourHandBranchEv);

// A coarser exact partition by the first replacement rank keeps all ten
// second-card outcomes in one process, sharing player/dealer memo tables.
// This is a performance partition only; it does not merge or reorder outcomes.
let firstRankBranchEv=0,firstRankBranchInsurance=0,firstRankBranchCount=0;
for(let first=0;first<10;first++) if(fourHandCounts[first]>0) {
  const branchArgs=[...fourHandArgs,String(first),'-1'];
  const branch=JSON.parse(execFileSync('/tmp/split-solver-native',branchArgs,{encoding:'utf8'}));
  firstRankBranchEv+=branch.ev;
  firstRankBranchInsurance+=branch.insuranceProbability;
  firstRankBranchCount++;
}
assert.equal(firstRankBranchCount,fourHandCounts.filter(count=>count>0).length,
  'Every physically available first replacement rank must be represented once');
assert.ok(Math.abs(firstRankBranchEv-fourHandNative.ev)<1e-10,
  'First-rank partition EVs must sum to full exact EV: '+firstRankBranchEv+' vs '+fourHandNative.ev);
assert.ok(Math.abs(firstRankBranchInsurance-fourHandNative.insuranceProbability)<1e-10,
  'First-rank partition insurance probabilities must sum to full exact result');
console.log('Native four-hand first-rank decomposition matches exact EV across',firstRankBranchCount,'partitions:',firstRankBranchEv);



