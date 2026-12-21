const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const counts = [24, 24, 24, 24, 24, 23, 24, 22, 24, 96];
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'split-aggregate-'));

try {
  for (let rank = 0; rank < 10; rank++) {
    fs.writeFileSync(path.join(directory, `first-rank-${rank}.json`), JSON.stringify({
      firstRank: rank,
      rootProbabilityMass: counts[rank] / 309,
      ev: rank + 0.25,
      insuranceProbability: 0,
      totalPlayerStates: 1,
      peakMemoStates: 1,
      peakMemoAllocatedBytes: 1
    }));
  }

  const script = path.join(__dirname, 'aggregate-split-branches.js');
  const valid = spawnSync(process.execPath, [script, directory], { encoding: 'utf8' });
  assert.equal(valid.status, 0, valid.stderr);
  const result = JSON.parse(valid.stdout);
  assert.equal(result.firstCardPartitions, 10);
  assert.equal(result.representedOrderedBranches, 100);
  assert.ok(Math.abs(result.rootProbabilityMass - 1) < 1e-12);
  assert.equal(result.ev, 47.5);

  const corrupted = JSON.parse(fs.readFileSync(path.join(directory, 'first-rank-0.json'), 'utf8'));
  corrupted.rootProbabilityMass += 0.01;
  fs.writeFileSync(path.join(directory, 'first-rank-0.json'), JSON.stringify(corrupted));
  const invalid = spawnSync(process.execPath, [script, directory], { encoding: 'utf8' });
  assert.notEqual(invalid.status, 0, 'aggregator must reject incorrect branch probability mass');

  console.log('Exact split branch aggregation accepts all ten correctly weighted ranks and rejects corrupted mass.');
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
