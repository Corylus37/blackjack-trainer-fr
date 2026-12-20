# Native split solver — validation and resource boundary

**Status:** research-only C++ prototype; not used by the production application.  
**Date:** 20 December 2026.

## State representation and correctness

The prototype uses a clean-room C++ implementation, an open-addressed transposition table, finite-shoe dealer-state memoization, and an exact two-card replacement draw for each split.

The player memo key is now packed into 10 bytes (80 bits):
- a 42-bit collision-free combinatorial rank of the ten-rank depletion vector, bounded by 74 player draws after the initial pair and dealer upcard;
- four 9-bit descriptors, using 36 bits for completed/pending hand state;
- a two-bit active-hand index. The hand count is inferred from the number of nonzero descriptors, which is safe because every live hand has a total of at least two.

The 74-card depletion bound follows from a maximum of 19 cards per split hand (four hands = 76 cards, less the two original pair cards already absent from the starting shoe). The 19-card maximum is attained by a pair 2 receiving an Ace, drawing seven more Aces to soft 20, a 2 to convert to hard 12, then nine Aces to reach 21. The rank maps a depletion vector to a ten-separator combination in an 84-position stars-and-bars space; its colex rank is the sum of binomial coefficients. C++ self-tests exhaustively check all vectors with total depletion up to four (1,001 vectors), verify the rank boundary, reject 75 cards, and independently enumerate the maximum number of cards in any non-Ace split hand (19). Pending hands do not store a wager bit because a doubled hand is immediately moved to the completed prefix; completed descriptors use that bit in the same slot used for the pending `count == 2` predicate.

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

The 128-, 160- and 224-million state budgets did not complete the full six-deck case. The 240-million and 256-million experiments test progressively smaller memo keys. This 10-byte encoding is a further memory optimization; the full four-hand benchmark remains diagnostic-only and continue-on-error.

## Interpretation and limitations

This does not prove that an exact four-hand solution is mathematically impossible. Earlier runs exceeded 224 million player states; the 256-million run and smaller key are diagnostic experiments, not production settings.

The prototype currently models ENHC settlement. It does not implement the hole-card/peek posterior, and it is not wired into the live-table solver or the browser application. No production integration is justified by these results.

The published retrograde-analysis reference also reports state graphs in the hundreds of millions and memory requirements in the multi-gigabyte range. Its source is GPL-3; no source code from it has been copied into this prototype.

## Production decision

- Do not integrate this native prototype into the web application.
- Do not raise the production JavaScript state cap to arbitrary values.
- Keep the existing explicit fallback when an exact split EV cannot finish.
- Never expose a partial EV as exact.
- Keep exact results, approximations and unavailable results distinctly labeled.

A general exact four-hand solution still requires a substantial algorithmic improvement or a separately justified high-resource execution path. Neither is validated yet.
