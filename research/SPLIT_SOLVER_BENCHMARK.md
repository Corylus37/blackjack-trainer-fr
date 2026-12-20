# Native split solver — validation and resource boundary

**Status:** research-only C++ prototype; not used by the production application.  
**Date:** 20 December 2026.

## State representation and correctness

The prototype uses a clean-room C++ implementation, an open-addressed transposition table, finite-shoe dealer-state memoization, and an exact two-card replacement draw for each split.

The player memo key is now packed into 14 bytes (112 available bits):
- 62 bits for the ten remaining-card depletion counters (six bits for each of A–9, eight bits for ten-valued cards);
- four 11-bit hand descriptors: total, soft status, done/locked status, re-split eligibility, the single decision-relevant `count == 2` bit, and doubled wager;
- four bits for active-hand index and hand count.

The former 12-bit descriptor stored the card count as a three-way value even though the solver only needs to distinguish exactly two cards from all other counts when double or re-split is available. Reducing this to one boolean bit is lossless for the actions represented by this solver. Completed hands use the same 11-bit slot with unused decision flags clear. The 62-bit depletion vector plus 48-bit hand state now fits in 110 bits, leaving two spare bits.

Completed hands may be canonicalized because their order no longer affects future decisions. The order of all pending hands is retained. A prior attempt to sort pending hands produced an independent physical-card EV mismatch; future-hand order is not discarded.

The key was expanded after finding that a total-only pending-hand representation could merge states with different pair, lock, done and double/split rights. The current representation keeps these distinctions.

## Differential exactness fixtures

The native prototype is compared against the JavaScript solver and finite-shoe physical-card references on:

| Fixture | Native EV |
|---|---:|
| Small finite shoe, pair 8 vs 6, two hands | 0.02387014991181669 |
| Six-deck shoe, pair 8 vs 6, two hands | 0.3278636599296761 |
| Eight-deck shoe, pair 8 vs 6, two hands | 0.3272779839067581 |
| Split-Ace re-split-limit regression | -0.0913612313612317 |
| Non-Ace re-split regression | 0.1573582050665382 |
| Sequential three-hand finite-shoe regression | 1.3996031746031747 |

These fixtures match the JavaScript/reference values within 1e-10. They validate these cases only, not every rules combination.

## Full six-deck, three-hand computation

The native solver completed the six-deck pair-8 vs dealer-6 case with a three-hand maximum:

- EV: **0.39476350388923642**
- Player states: **17,800,598**
- Dealer compositions memoized: **622,246**
- Dealer graph nodes: **102**
- Maximum dealer draw depth: **8**
- Runtime: **19,403 ms**

This is a completed exact dynamic-programming result for the prototype's ENHC/S17/DAS/any-two-double model. It has not been independently cross-checked against a second full-shoe implementation; the differential tests above validate the implementation on tractable finite-shoe cases.

The three-hand full-shoe computation is now a required CI step rather than a continue-on-error diagnostic.

## Full six-deck, four-hand benchmark

The diagnostic case is pair 8 vs dealer 6, six decks, S17, DAS, double on any two cards, one card after splitting Aces, no re-splitting Aces, ENHC settlement, and a four-hand maximum.

With the earlier 128-million and 160-million state budgets, no EV was returned. The 224-million budget reached 220 million states and still failed. The current research branch reduces each memo key from 15 to 14 bytes and raises the diagnostic-only state budget to 240 million. The 14-byte representation is lossless because only the predicate `count == 2` affects the legal double/re-split actions; larger card counts are equivalent for this solver's future decisions. This is an experiment, not a production setting. The full four-hand benchmark remains continue-on-error so it cannot hide correctness-test failures.

## Interpretation and limitations

This does not prove that an exact four-hand solution is mathematically impossible. It shows that the current implementation needs more than 224 million player states for this representative six-deck case, with multi-minute native execution and multi-gigabyte memory requirements. The 240-million experiment will establish whether the next compact-key budget is sufficient.

The prototype currently models ENHC settlement. It does not implement the hole-card/peek posterior, and it is not wired into the live-table solver or the browser application. No production integration is justified by these results.

The published retrograde-analysis reference also reports state graphs in the hundreds of millions and memory requirements in the multi-gigabyte range. Its source is GPL-3; no source code from it has been copied into this prototype.

## Production decision

- Do not integrate this native prototype into the web application.
- Do not raise the production JavaScript state cap to arbitrary values.
- Keep the existing explicit fallback when an exact split EV cannot finish.
- Never expose a partial EV as exact.
- Keep exact results, approximations and unavailable results distinctly labeled.

A general exact four-hand solution still requires a substantial algorithmic improvement or a separately justified high-resource execution path. Neither is validated yet.
