const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

// Six-deck ENHC/S17, pair 8 against dealer 6, DAS, double on any two,
// three-hand maximum, no Ace re-split. This full-shoe value was first solved
// by the native exact DP and is retained as a regression for search pruning
// and compact-state-key changes.
const args = [
  '6','8','6','3','1','1','0','0','1','2','11',
  '24','24','24','24','24','23','24','22','24','96'
];
const result = JSON.parse(execFileSync('/tmp/split-solver-native', args, { encoding: 'utf8' }));
const expected = 0.39476350388923642;
assert.ok(
  Number.isFinite(result.ev) && Math.abs(result.ev - expected) < 1e-10,
  'Exact six-deck three-hand EV regression: expected ' + expected + ', got ' + result.ev
);
assert.ok(result.playerStates > 0 && result.playerStates < 32000000,
  'Three-hand full-shoe solve must finish within its explicit 32M research budget');
console.log('Exact six-deck three-hand full-shoe EV regression passed:', result.ev,
  '(' + result.playerStates + ' player states)');
