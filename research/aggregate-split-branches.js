const fs=require('node:fs');
const path=require('node:path');

const directory=process.argv[2]||'results';
const expectedFirstRankCounts=[24,24,24,24,24,23,24,22,24,96];
const initialCards=309;
const files=fs.readdirSync(directory).filter(name=>/^first-rank-\\d(?:-second-\\d-\\d)?\\.json$/.test(name)).sort();
const full=new Map();
const groups=Array.from({length:10},()=>[]);
let ev=0,insuranceProbability=0,rootProbabilityMass=0,totalPlayerStates=0,peakMemoStates=0,peakMemoAllocatedBytes=0;

function validateCounters(result,file) {
  if(!Number.isFinite(result.ev)||!Number.isFinite(result.insuranceProbability))
    throw new Error('Non-finite exact result in '+file);
  if(!Number.isSafeInteger(result.totalPlayerStates)||result.totalPlayerStates<=0
    ||result.playerStates!==result.totalPlayerStates||result.discardedPlayerStates!==0
    ||!Number.isSafeInteger(result.dealerCompositions)||result.dealerCompositions<=0)
    throw new Error('Invalid exact solver counters in '+file);
}

for(const file of files) {
  const fullMatch=/^first-rank-(\\d)\\.json$/.exec(file);
  const groupMatch=/^first-rank-(\\d)-second-(\\d)-(\\d)\\.json$/.exec(file);
  if(!fullMatch&&!groupMatch)continue;
  const result=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'));
  const rank=Number((fullMatch||groupMatch)[1]);
  if(rank<0||rank>9||result.firstRank!==rank)throw new Error('Partition identity mismatch in '+file);
  validateCounters(result,file);
  if(fullMatch) {
    if(full.has(rank)||groups[rank].length)throw new Error('Duplicate or mixed full/partial partition for first rank '+rank);
    if(result.secondRankMin!==undefined||result.secondRankMax!==undefined) {
      if(result.secondRankMin!==-1||result.secondRankMax!==-1)throw new Error('Full partition has a second-rank filter in '+file);
    }
    const expectedMass=expectedFirstRankCounts[rank]/initialCards;
    if(!Number.isFinite(result.rootProbabilityMass)||Math.abs(result.rootProbabilityMass-expectedMass)>1e-12)
      throw new Error('Incorrect root probability mass in '+file+': '+result.rootProbabilityMass+' expected '+expectedMass);
    full.set(rank,result);
  } else {
    if(full.has(rank))throw new Error('Duplicate or mixed full/partial partition for first rank '+rank);
    const start=Number(groupMatch[2]),end=Number(groupMatch[3]);
    if(start<0||end>9||start>end||result.secondRankMin!==start||result.secondRankMax!==end)
      throw new Error('Second-rank group identity mismatch in '+file);
    const remaining=[...expectedFirstRankCounts];
    remaining[rank]--;
    const expectedMass=(expectedFirstRankCounts[rank]/initialCards)
      *(remaining.slice(start,end+1).reduce((sum,count)=>sum+count,0)/308);
    if(!Number.isFinite(result.rootProbabilityMass)||Math.abs(result.rootProbabilityMass-expectedMass)>1e-12)
      throw new Error('Incorrect grouped root probability mass in '+file+': '+result.rootProbabilityMass+' expected '+expectedMass);
    for(const existing of groups[rank]) {
      if(start<=existing.end&&end>=existing.start)throw new Error('Overlapping second-rank groups for first rank '+rank);
    }
    groups[rank].push({start,end,result,file});
  }
}

for(let rank=0;rank<10;rank++) {
  if(full.has(rank)) {
    if(groups[rank].length)throw new Error('Full partition cannot be combined with second-rank groups for '+rank);
    const result=full.get(rank);
    ev+=result.ev;insuranceProbability+=result.insuranceProbability;rootProbabilityMass+=result.rootProbabilityMass;
    totalPlayerStates+=result.totalPlayerStates;peakMemoStates=Math.max(peakMemoStates,result.peakMemoStates||0);
    peakMemoAllocatedBytes=Math.max(peakMemoAllocatedBytes,result.peakMemoAllocatedBytes||0);
    continue;
  }
  const rankGroups=groups[rank].sort((a,b)=>a.start-b.start);
  if(!rankGroups.length)throw new Error('Missing first-card partition '+rank);
  let nextSecond=0;
  for(const group of rankGroups) {
    if(group.start!==nextSecond)throw new Error('Missing or duplicated second-rank coverage for first rank '+rank+' at '+nextSecond);
    nextSecond=group.end+1;
    const result=group.result;
    ev+=result.ev;insuranceProbability+=result.insuranceProbability;rootProbabilityMass+=result.rootProbabilityMass;
    totalPlayerStates+=result.totalPlayerStates;peakMemoStates=Math.max(peakMemoStates,result.peakMemoStates||0);
    peakMemoAllocatedBytes=Math.max(peakMemoAllocatedBytes,result.peakMemoAllocatedBytes||0);
  }
  if(nextSecond!==10)throw new Error('Second-rank groups do not cover all ten ranks for first rank '+rank);
}
if(Math.abs(rootProbabilityMass-1)>1e-12)throw new Error('Root probability mass does not sum to one: '+rootProbabilityMass);
console.log(JSON.stringify({ev,insuranceProbability,rootProbabilityMass,firstCardPartitions:10,partitionFiles:files.length,representedOrderedBranches:100,totalPlayerStates,peakMemoStates,peakMemoAllocatedBytes},null,2));
