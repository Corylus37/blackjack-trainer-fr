const fs=require('node:fs');
const path=require('node:path');

const directory=process.argv[2]||'results';
const files=fs.readdirSync(directory).filter(name=>/^first-rank-\\d\\.json$/.test(name)).sort();
if(files.length!==10) {
  throw new Error('Expected all 10 exact first-card partitions, received '+files.length);
}
const ranks=new Set();
let ev=0,insuranceProbability=0,totalPlayerStates=0,peakMemoStates=0,peakMemoAllocatedBytes=0;
for(const file of files) {
  const match=/^first-rank-(\\d)\\.json$/.exec(file);
  const rank=Number(match[1]);
  if(ranks.has(rank))throw new Error('Duplicate first-card partition '+rank);
  ranks.add(rank);
  const result=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'));
  if(!Number.isFinite(result.ev)||!Number.isFinite(result.insuranceProbability)) {
    throw new Error('Non-finite exact result in '+file);
  }
  ev+=result.ev;
  insuranceProbability+=result.insuranceProbability;
  totalPlayerStates+=result.totalPlayerStates;
  peakMemoStates=Math.max(peakMemoStates,result.peakMemoStates);
  peakMemoAllocatedBytes=Math.max(peakMemoAllocatedBytes,result.peakMemoAllocatedBytes);
}
for(let rank=0;rank<10;rank++)if(!ranks.has(rank))throw new Error('Missing first-card partition '+rank);
console.log(JSON.stringify({ev,insuranceProbability,firstCardPartitions:files.length,representedOrderedBranches:100,totalPlayerStates,peakMemoStates,peakMemoAllocatedBytes},null,2));
