# Native split solver — validation and resource boundary

**Status:** research-only C++ prototype; not used by the production application.  
**Date:** 20 December 2026.

## Exactness checks passed

The prototype uses a clean-room implementation, a 16-byte canonical memo key, an open-addressed transposition table, finite-shoe dealer-state memoization, and an exact two-card replacement draw for each split.

CI has compared it against the existing JavaScript solver on:

| Fixture | Result |
|---|---:|
| Small finite shoe, pair 8 vs 6, two hands | EV 0.02387014991181669 |
| Six-deck shoe, pair 8 vs 6, two hands | EV 0.3278636599296761 |
| Small finite shoe, split-Ace re-split-limit regression, three hands | EV -0.0913612313612317 |

All three comparisons matched the JavaScript exact result within (10^{-10}). These tests validate those fixtures only; they do not prove every rule combination.

The Ace fixture specifically checks that one hand consuming the remaining split slot prevents another locked split-Ace hand from re-splitting. The solver preserves the active hand and only canonicalizes the untouched pending-hand suffix. A more aggressive attempt to permute the active hand with future hands failed a small-shoe comparison and was reverted.

## Six-deck three-hand diagnostic

The same six-deck pair-8 vs dealer-6 case was also tested with a three-hand maximum. The research budget for this tier is 12 million player states. The run reached 10 million states and then reported `player state budget exceeded` at the 12-million limit. No EV was returned.

## Full six-deck, four-hand benchmark

The diagnostic case is pair 8 vs dealer 6, six decks, S17, DAS, double on any two cards, one card after splitting Aces, no re-splitting Aces, ENHC settlement, and a four-hand maximum.

The native solver was run with increasing state budgets:

- 8 million: exceeded.
- 16 million: exceeded.
- 32 million: exceeded.
- 64 million: exceeded.
- 128 million: exceeded after reaching the configured limit.

At the 128-million limit, the progress log reached 125 million states and then reported `player state budget exceeded`. The run took approximately 5 minutes 35 seconds from the first 5-million-state progress marker to the budget error. No EV was returned.

The 128-million-entry configuration reserves approximately 4.1 GB for the memo table's slot array, 16-byte keys, and double values. This is a capacity estimate from the data structures, not a measured peak-RSS figure. The benchmark does not include hole-card/peek posterior handling; its dealer-natural settlement is ENHC.

## Interpretation

This is not evidence that an exact solution is mathematically impossible. It is evidence that this implementation needs more than 128 million player states for this representative six-deck four-hand case, with multi-minute native execution and multi-gigabyte memory reservation. That is not an acceptable general-purpose browser budget, particularly for mobile devices.

The published retrograde-analysis reference also reports state graphs in the hundreds of millions and memory requirements in the multi-gigabyte range. Its source is GPL-3; no source code from it has been copied into this prototype.

## Production decision

- Do not integrate this native prototype into the web application.
- Do not raise the production JavaScript state cap to arbitrary values.
- Keep the existing explicit fallback when an exact split EV cannot finish.
- Never expose a partial EV as exact.
- Continue to label exact results, approximations, and unavailable results distinctly.

A genuinely general exact four-hand solution will require a substantially more compact algorithm, an offline/high-memory execution path, or a separately justified resource tier. None is validated by this prototype.
