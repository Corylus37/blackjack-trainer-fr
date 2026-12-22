const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const counts = [24, 24, 24, 24, 24, 23, 24, 22, 24, 96];
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'split-aggregate-'));

function resultBase(firstRank, rootProbabilityMass, ev) {
  return {
    firstRank, rootProbabilityMass, ev, insuranceProbability: 0,
    playerStates: 10, totalPlayerStates: 10, discardedPlayerStates: 0,
    dealerCompositions: 1, peakMemoStates: 1, peakMemoAllocatedBytes: 1
  };
}
function run(script) {
  return spawnSync(process.execPath, [script, directory], { encoding: 'utf8' });
}
const script = path.join(__dirname, 'aggregate-split-branches.js');

try {
  let expectedEv = 0;
  // Six previously completed exact first-card partitions remain reusable.
  for (const rank of [3, 4, 5, 6, 8, 9]) {
    const ev = rank + 0.25;
    expectedEv += ev;
    fs.writeFileSync(path.join(directory, `first-rank-${rank}.json`),
      JSON.stringify(resultBase(rank, counts[rank] / 309, ev)));
  }

  // The four expensive first-card partitions are represented by five
  // contiguous groups of two ordered second-card ranks each.
  for (const firstRank of [0, 1, 2, 7]) {
    const remaining = [...counts];
    remaining[firstRank]--;
    for (let group = 0; group < 5; group++) {
      const start = group * 2;
      const end = start + 1;
      const mass = (counts[firstRank] / 309)
        * (remaining.slice(start, end + 1).reduce((sum, count) => sum + count, 0) / 308);
      const ev = firstRank + group / 10;
      expectedEv += ev;
      const result = resultBase(firstRank, mass, ev);
      result.secondRankMin = start;
      result.secondRankMax = end;
      fs.writeFileSync(path.join(directory,
        `first-rank-${firstRank}-second-${start}-${end}.json`), JSON.stringify(result));
    }
  }

  const valid = run(script);
  assert.equal(valid.status, 0, valid.stderr);
  const aggregate = JSON.parse(valid.stdout);
  assert.equal(aggregate.firstCardPartitions, 10);
  assert.equal(aggregate.partitionFiles, 26);
  assert.equal(aggregate.representedOrderedBranches, 100);
  assert.ok(Math.abs(aggregate.rootProbabilityMass - 1) < 1e-12);
  assert.ok(Math.abs(aggregate.ev - expectedEv) < 1e-12);

  const corruptFile = path.join(directory, 'first-rank-0-second-0-1.json');
  const corrupt = JSON.parse(fs.readFileSync(corruptFile, 'utf8'));
  corrupt.rootProbabilityMass += 0.01;
  fs.writeFileSync(corruptFile, JSON.stringify(corrupt));
  assert.notEqual(run(script).status, 0, 'aggregator must reject incorrect grouped probability mass');

  fs.rmSync(corruptFile);
  const gap = run(script);
  assert.notEqual(gap.status, 0, 'aggregator must reject missing second-rank coverage');

  console.log('Exact split aggregation accepts six full partitions plus 20 grouped partitions, and rejects bad mass or incomplete coverage.');
} finally {
  fs.rmSync(directory, { recursive: true, force: true });
}
