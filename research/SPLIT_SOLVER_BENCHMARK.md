# Native split solver — validation and resource boundary

**Status:** research-only C++ prototype; not used by the production application.  
**Date:** 20 December 2026.

## State representation and correctness

The prototype uses a clean-room C++ implementation, an open-addressed transposition table, finite-shoe dealer-state memoization, and an exact two-card replacement draw for each split.

The player memo key is now packed into 11 bytes (86 used bits):
- a collision-free combinatorial rank of the ten-rank depletion vector, using fewer than 42 bits because no round can draw more than 74 player cards after the initial pair and dealer upcard;
- four 10-bit hand descriptors (total, soft, terminal, re-split eligibility, whether exactly two cards remain relevant to double/re-split rights, and doubled wager);
- four bits for active-hand index and hand count.

The 74-card depletion bound follows from a maximum of 19 cards per split hand (four hands = 76 cards, less the two original pair cards already absent from the starting shoe). The 19-card maximum is attained by a pair 2 receiving an Ace, drawing seven more Aces to soft 20, a 2 to convert to hard 12, then nine Aces to reach 21. The rank maps a depletion vector to a ten-separator combination in an 84-position stars-and-bars space; its colex rank is the sum of binomial coefficients. A C++ self-test exhaustively checks all vectors with total depletion up to four (1,001 vectors), verifies the rank boundary, and rejects 75 cards. The hand descriptor uses a single `count == 2` predicate because no other count changes the legal actions once the double and pair eligibility flags are considered.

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

With a 128-million player-state budget, the progress log reached 125 million states and then reported `player state budget exceeded`. No EV was returned. The run took approximately 3 minutes 37 seconds from the first 5-million-state progress marker to the budget error.

The latest research branch raises this diagnostic-only budget to 160 million. This is an experiment, not a production setting. The 16-byte key lowers memo storage, but the total state count remains the limiting factor. The full four-hand benchmark continues to be explicitly marked continue-on-error so it cannot hide failures in correctness tests.

## Interpretation and limitations

This does not prove that an exact four-hand solution is mathematically impossible. It shows that the current implementation needs more than 128 million player states for this representative six-deck case, with multi-minute native execution and multi-gigabyte memory requirements.

The prototype currently models ENHC settlement. It does not implement the hole-card/peek posterior, and it is not wired into the live-table solver or the browser application. No production integration is justified by these results.

The published retrograde-analysis reference also reports state graphs in the hundreds of millions and memory requirements in the multi-gigabyte range. Its source is GPL-3; no source code from it has been copied into this prototype.

## Production decision

- Do not integrate this native prototype into the web application.
- Do not raise the production JavaScript state cap to arbitrary values.
- Keep the existing explicit fallback when an exact split EV cannot finish.
- Never expose a partial EV as exact.
- Keep exact results, approximations and unavailable results distinctly labeled.

A general exact four-hand solution still requires a substantial algorithmic improvement or a separately justified high-resource execution path. Neither is validated yet.
