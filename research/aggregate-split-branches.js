const fs=require('node:fs');
const path=require('node:path');

const directory=process.argv[2]||'results';
const files=fs.readdirSync(directory).filter(name=>/^branch-\\d-\\d\\.json$/.test(name)).sort();
if(files.length!==100) {
  throw new Error('Expected 100 exact root branches, received '+files.length);
}
let ev=0,insuranceProbability=0,totalPlayerStates=0,peakMemoStates=0,peakMemoAllocatedBytes=0;
for(const file of files) {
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
console.log(JSON.stringify({ev,insuranceProbability,branches:files.length,totalPlayerStates,peakMemoStates,peakMemoAllocatedBytes},null,2));
