const fs=require('node:fs');
const path=require('node:path');

const directory=process.argv[2]||'results';
const files=fs.readdirSync(directory).filter(name=>/^branch-\d-\d\.json$/.test(name)).sort();
const expected=[];
for(let first=0;first<10;first++)for(let second=first;second<10;second++)expected.push(`branch-${first}-${second}.json`);
if(files.length!==55||expected.some(name=>!files.includes(name))) {
  throw new Error('Expected exactly the 55 unordered exact root branches, received '+files.length);
}
let ev=0,insuranceProbability=0,totalPlayerStates=0,peakMemoStates=0,peakMemoAllocatedBytes=0;
for(const file of files) {
  const result=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'));
  if(!Number.isFinite(result.ev)||!Number.isFinite(result.insuranceProbability)) {
    throw new Error('Non-finite exact result in '+file);
  }
  const match=/^branch-(\d)-(\d)\.json$/.exec(file);
  const multiplicity=match[1]===match[2]?1:2;
  ev+=multiplicity*result.ev;
  insuranceProbability+=multiplicity*result.insuranceProbability;
  totalPlayerStates+=result.totalPlayerStates;
  peakMemoStates=Math.max(peakMemoStates,result.peakMemoStates);
  peakMemoAllocatedBytes=Math.max(peakMemoAllocatedBytes,result.peakMemoAllocatedBytes);
}
console.log(JSON.stringify({ev,insuranceProbability,evaluatedBranches:files.length,representedOrderedBranches:100,totalPlayerStates,peakMemoStates,peakMemoAllocatedBytes},null,2));
