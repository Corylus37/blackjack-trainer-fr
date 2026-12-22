# Native split solver — validation and resource boundary

**Status:** research-only C++ prototype; not used by the production application.  
**Date:** 20 December 2026.

## State representation and correctness

The prototype uses a clean-room C++ implementation, an open-addressed transposition table, finite-shoe dealer-state memoization, and an exact two-card replacement draw for each split.

The player memo key is now packed into 11 bytes (81 used bits):
- a 43-bit collision-free combinatorial rank of the ten-rank depletion vector, bounded by 78 player draws after the initial pair and dealer upcard;
- four 9-bit descriptors, using 36 bits for completed/pending hand state;
- a two-bit active-hand index. The hand count is inferred from the number of nonzero descriptors, which is safe because every live hand has a total of at least two.

The 78-card depletion bound follows from a maximum of 20 cards per split hand when split Aces may be played normally (four hands = 80 cards, less the two original pair cards already absent from the starting shoe). The 20-card maximum is attained by a pair Ace receiving an Ace, drawing eight more Aces to soft 20, a 2 to convert to hard 12, then nine Aces to reach 21. The one-card-after-split-Aces rule is stricter. The rank maps a depletion vector to a ten-separator combination in an 88-position stars-and-bars space; its colex rank is the sum of binomial coefficients. C++ self-tests exhaustively check all vectors with total depletion up to four (1,001 vectors), verify the rank boundary, reject 79 cards, independently enumerate the maximum number of cards in any split hand, including unlocked split Aces (20), and exercise 300 generation-tagged memo resets, including 8-bit generation wrap. Pending hands do not store a wager bit because a doubled hand is immediately moved to the completed prefix; completed descriptors use that bit in the same slot used for the pending `count == 2` predicate.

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

These fixtures match the JavaScript/reference values within 1e-10. An additional finite-shoe four-hand fixture with two available non-Ace re-splits matches the JavaScript exact composition solver at EV **3.192460317460317**. These fixtures validate these cases only, not every rules combination.

## Full six-deck, three-hand computation

The native solver completed the six-deck pair-8 vs dealer-6 case with a three-hand maximum:

- EV: **0.39476350388923642**
- Player states: **17,800,598**
- Dealer compositions memoized: **622,246**
- Dealer graph nodes: **102**
- Maximum dealer draw depth: **8**
- Runtime: **19,403 ms**

This is a completed exact dynamic-programming result for the prototype's ENHC/S17/DAS/any-two-double model. It has not been independently cross-checked against a second full-shoe implementation; the differential tests above validate the implementation on tractable finite-shoe cases.

The latest completed CI run with the corrected live-memo accounting and the reduced three-hand cap reports EV **0.39476350388923648**, **45,034,510** cumulative memo-miss states, **9,932,413** peak live memo entries, **471,772,160 bytes** of allocated memo capacity and **63,823 ms**. The process RSS peak was **382,196 KiB**. The exact EV is unchanged from the prior full-shoe run. The three-hand cap is 16 million states; the earlier four-hand diagnostic used 32 million, while the follow-up branch tests a 64-million-state cap per process. The three-hand full-shoe computation is a required CI step rather than a continue-on-error diagnostic.

## Full six-deck, four-hand benchmark

The long four-hand diagnostic runs separately from the mandatory application test suite. It is research-only and has a six-hour job timeout. The solve step is limited to 350 minutes so the artifact-upload step can preserve any completed partitions before the job deadline. The diagnostic is required when enabled and its result is not used to publish the application.


The diagnostic case is pair 8 vs dealer 6, six decks, S17, DAS, double on any two cards, one card after splitting Aces, no re-splitting Aces, ENHC settlement, and a four-hand maximum.

### Exact root-card parallel decomposition

The solver can restrict a run to one first replacement-card rank while retaining all second-card outcomes in the same process. This coarser exact partition preserves memo reuse across the ten possible second replacement ranks. The underlying outcomes remain fully ordered; no rank-swapping symmetry is assumed. Each outcome retains the original without-replacement probability
\[
P(r_1,r_2)=\frac{c_{r_1}}{N}\cdot\frac{c_{r_2}-[r_1=r_2]}{N-1},
\]
so its reported EV and insurance probability are already probability-weighted contributions, not conditional branch values. Summing the ten first-rank contributions (each containing its ten ordered second-rank outcomes) reconstructs the complete root expectation.

A finite-shoe four-hand differential test enumerates all **31** physically available ordered replacement-card branches and matches the unsplit native result: **3.1924603174603168** versus **3.192460317460317**, within the 1e-10 tolerance. This validates the decomposition on that fixture only; it is not evidence that the full six-deck aggregate has completed.

The native solver emits a flushed progress record after each additional 25 million cumulative player memo misses in the 64-million-state cache experiment. This lower-frequency telemetry keeps the full Actions log retrievable while retaining useful throughput and memory checkpoints. Each record includes cumulative states, current live memo entries, peak memo entries, allocated memo bytes, process peak RSS from `getrusage`, and elapsed wall-clock seconds. Each partition has its own Actions job named with its first-rank ID, so progress and memory measurements remain isolated in that job's log. These are diagnostic counters: cumulative states include recomputation after exact partition retries, allocated memo bytes cover the player memo's reserved storage rather than total process memory, and RSS is a process peak rather than an instantaneous reading. The solver's JSON result remains written separately and is emitted only after that partition completes.

The CI diagnostic evaluates ten first-rank partitions as ten independent matrix jobs, with up to ten GitHub-hosted runners in parallel and a 64-million-live-state cap per process (up from 32 million). Each runner owns one partition and its memo table, avoiding four large processes competing for memory on a single runner. Each partition includes all ten ordered second-rank outcomes and shares its exact player/dealer memo tables across those outcomes. The aggregation step requires all ten JSON results and sums their EV and insurance contributions; together they represent all 100 ordered physical-card branches. Missing or non-finite branch results prevent an aggregate from being reported.

The first two-worker, 100-process batch reached its 90-minute job timeout after only a small subset of branch files had completed. This exposed excessive loss of memo reuse when every ordered pair was isolated into a separate process; its aggregation correctly had no complete data to consume and no EV was reported. A proposed 55-branch reduction by swapping replacement ranks was rejected: the finite-shoe differential fixture demonstrates that ordered branches (1,2) and (2,1) have different EV contributions. The reason is sequential play with without-replacement depletion: the first resulting hand is played before the second, so changing the first replacement rank can change the cards available to later decisions. The exact workload must retain all 100 ordered branches. The second six-hour diagnostic (GitHub Actions run 50849208405, 21 December 2026) used four workers and first-rank partitions with live telemetry. It reached the configured 360-minute job timeout and was cancelled; the solve step was terminated, artifact upload was skipped, no branch files were available, and aggregation did not run. The last progress records available in the retrieved log prefix (20:35 UTC) showed approximately 5.9–6.1 billion cumulative memo misses in each of the four active first-rank workers; this is not evidence that the processes stopped at that timestamp because the retrieved log content was truncated. No complete EV was produced. The first attempt (run 50780714189) had also timed out, before telemetry was added. The full six-deck four-hand EV remains unreported.

The follow-up diagnostic on PR #248 increases the per-process live memo cap to 64 million, runs all ten first-rank partitions as independent matrix jobs (up to ten public GitHub-hosted runners), emits lower-volume progress telemetry, and uploads each completed partition even if another partition times out. It can restore validated partition artifacts from a prior run and skip recomputation for those ranks. The aggregate remains gated on all ten successful partitions and verifies the expected first-rank probability masses sum to one.

The monolithic 128-, 160-, 224- and 240-million state budgets did not complete the full six-deck case. The 256-million experiment with an 11-byte key reached 255 million states and then hit its cap without returning an EV. The 32-million-cap telemetry run used adaptive recursive partitioning at player chance nodes; this follow-up branch tests the same exact decomposition with a 64-million live-state cap: it first shares memoized states across sibling outcomes, and if the combined subtree exceeds the configured live-state budget it discards the incomplete sum and retries each sibling independently. The same grouped-first strategy is applied recursively inside each child. Memo resets use an 8-bit generation tag per hash slot, making ordinary resets O(1); only generation wrap clears the 67-million-byte tag array. This is exact decomposition of chance expectations, not pruning or approximation. The partition budget is enforced against `memo_.size()` immediately before each memo insertion, not merely when entering a recursive state. The insertion-time check is essential because a parent state can be computed while recursive descendants populate the memo; checking only on function entry leaves room for the memo to grow before the parent is inserted. This closes a real accounting hole: nested `clearMemo()` calls reset the work counter while sibling/parent work can still leave live memo entries, so using that counter as a memory ceiling could allow the memo to exceed the configured state cap. The forced one-state test exposed a peak of six entries under the old guard; the guard now checks the actual live-key count before admitting another state. The updated regression asserts that the measured live memo peak stays at or below one entry when the test budget is one. The benchmark now reports distinct quantities: `totalPlayerStates` counts memo misses across all partitions and retries (so repeated work is counted again); `peakMemoStates` is the maximum number of entries simultaneously stored in the player memo; `peakMemoAllocatedBytes` estimates the memo's allocated vector capacities (slot array, generation tags, keys and value arrays), including the preallocated hash table, but excludes allocator overhead, dealer memo tables, stack, executable and process-wide RSS; `playerStates` is retained as a compatibility field and equals the cumulative count at solve completion; `discardedPlayerStates` currently counts work abandoned by the top-level shared-to-partitioned retry, not every nested incomplete attempt; and `partitionRetries` counts retry transitions. The memo's `size()` reports the number of live keys in its key vector, not hash-table capacity. The memo reset self-test now checks size growth and return to zero over 300 generation cycles. The forced-partition differential test asserts its deliberately tiny 32-state live-memo ceiling, nonzero allocation accounting, and consistent cumulative/discarded counters. A CI run after these changes is required before treating the metrics as validated.

## Interpretation and limitations

This does not prove that an exact four-hand solution is mathematically impossible. Earlier monolithic runs exceeded 240 million player states. The adaptive partitioned experiment first tries to share memoized states across all sibling outcomes of a chance node while the subproblem remains within its configured live-state budget (32 million in the prior run, 64 million in this follow-up). If the combined subtree exceeds that budget, it discards the incomplete sum and retries each sibling as an independent exact partition, recursively applying the same grouped-first strategy within each child. Repeated states across partitions may be recomputed, increasing total work but reducing peak memo memory. This remains a diagnostic experiment, not a production setting.

The prototype currently models ENHC settlement. The adaptive partitioning changes only cache lifetime: every retried chance child is recomputed from its original state, and no partial EV sum is reused. Each complete chance expectation and its insurance probability are accumulated with the original physical-card probabilities. It does not implement the hole-card/peek posterior, and it is not wired into the live-table solver or the browser application. No production integration is justified by these results.

The published retrograde-analysis reference also reports state graphs in the hundreds of millions and memory requirements in the multi-gigabyte range. Its source is GPL-3; no source code from it has been copied into this prototype.

## Production decision

- Do not integrate this native prototype into the web application.
- Do not raise the production JavaScript state cap to arbitrary values.
- Keep the existing explicit fallback when an exact split EV cannot finish.
- Never expose a partial EV as exact.
- Keep exact results, approximations and unavailable results distinctly labeled.

A general exact four-hand solution still requires a substantial algorithmic improvement or a separately justified high-resource execution path. Neither is validated yet.


The 64-million-cache diagnostic emits each partition's first-rank identity and root probability mass. The aggregator verifies that each filename matches its encoded rank, each partition mass matches the exact six-deck pair-8/dealer-6 composition (309 cards remaining), and the ten root masses sum to one within 1e-12 before reporting an EV. This is an additional completeness/weighting check; it does not replace the exact branch calculations.
