const fs=require('node:fs');
const path=require('node:path');

const directory=process.argv[2]||'results';
const files=fs.readdirSync(directory).filter(name=>/^first-rank-\d\.json$/.test(name)).sort();
if(files.length!==10) {
  throw new Error('Expected all 10 exact first-card partitions, received '+files.length);
}
const ranks=new Set();
let ev=0,insuranceProbability=0,rootProbabilityMass=0,totalPlayerStates=0,peakMemoStates=0,peakMemoAllocatedBytes=0;
const expectedFirstRankCounts=[24,24,24,24,24,23,24,22,24,96];
const initialCards=309;
for(const file of files) {
  const match=/^first-rank-(\d)\.json$/.exec(file);
  const rank=Number(match[1]);
  if(ranks.has(rank))throw new Error('Duplicate first-card partition '+rank);
  ranks.add(rank);
  const result=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'));
  if(result.firstRank!==rank)throw new Error('Partition identity mismatch in '+file);
  const expectedMass=expectedFirstRankCounts[rank]/initialCards;
  if(!Number.isFinite(result.rootProbabilityMass)||Math.abs(result.rootProbabilityMass-expectedMass)>1e-12) {
    throw new Error('Incorrect root probability mass in '+file+': '+result.rootProbabilityMass+' expected '+expectedMass);
  }
  if(!Number.isFinite(result.ev)||!Number.isFinite(result.insuranceProbability)) {
    throw new Error('Non-finite exact result in '+file);
  }
  ev+=result.ev;
  insuranceProbability+=result.insuranceProbability;
  rootProbabilityMass+=result.rootProbabilityMass;
  totalPlayerStates+=result.totalPlayerStates;
  peakMemoStates=Math.max(peakMemoStates,result.peakMemoStates);
  peakMemoAllocatedBytes=Math.max(peakMemoAllocatedBytes,result.peakMemoAllocatedBytes);
}
for(let rank=0;rank<10;rank++)if(!ranks.has(rank))throw new Error('Missing first-card partition '+rank);
if(Math.abs(rootProbabilityMass-1)>1e-12)throw new Error('First-card root probability mass does not sum to one: '+rootProbabilityMass);
console.log(JSON.stringify({ev,insuranceProbability,rootProbabilityMass,firstCardPartitions:files.length,representedOrderedBranches:100,totalPlayerStates,peakMemoStates,peakMemoAllocatedBytes},null,2));
