# Deferred in-game calculation scenarios

These are recording worksheets, not passing oracle fixtures. The owner defers all numerical in-game values. Empty cells are intentionally unknown, never zero. The fixed 30-minute warp/gap and ×3/×4 labels below are scenario requirements from the handoff, not invented observations.

Use the named available reference balance, or substitute a comparable live event and record its exact balance/version. `evergreen` means Motherland. Reference event IDs here are present in the current asset manifests; a future event rotation is not a blocker for drafting the case. Preserve the actual balance data used when a case is filled.

## Recording rules

- Photograph/screenshot the clock with every start, log-in, purchase, payout and finish. Record local timezone and UTC instants; distinguish simulated warp time from wall time.
- Record all owned generator tiers, including zero/unowned tiers; every relevant researcher ID/level, propaganda/custom multiplier, crit state, resource/earned stock, comrades, rate and trades. Include exact cycle time left where known.
- Nothing is bought unless that scenario explicitly permits it. Record every paid resource, comrade and lower-generator cost. No capsules, airdrops, mission rewards, ads, card upgrades or trade changes may slip into a production run unrecorded.
- For offline runs record the payout before any purchase and again after the purchase. Select welcome-back ads explicitly and record the current in-game session/counter/reset state; do not assume that a balance field name proves the formula.
- Record tracker mode/options, displayed ETA/range, calculation instant and any known-limit warning. Keep observed game results independent of tracker predictions. An expected average and a random crit outcome are different evidence.
- Basic ETA, Custom Objective and Planner are separate cases. The Planner currently uses average production, assumes the selected industry is unlocked and holds the starting RevRush multiplier for the whole plan. Boundary/crit/session cases identify those limits rather than hiding them in generous tolerances.

## Coverage index

| ID | Scenario | Reference game / balance |
|---|---|---|
| S01 | [Short online, one or two tiers](#s01) | AdCom / evergreen |
| S02 | [Long offline, several tiers](#s02) | Ages / architecture-bal-18 |
| S03 | [Thirty-minute time warp](#s03) | AdCom / evergreen |
| S04 | [Longer time warp](#s04) | Ages / architecture-bal-18 |
| S05 | [Deep online chain](#s05) | AdCom / fuspet-bal-32 |
| S06 | [Own mission limited by comrades](#s06) | AdCom / evergreen |
| S07 | [Own mission with auto-buy](#s07) | Ages / architecture-bal-18 |
| S08 | [Collect resource with existing progress](#s08) | AdCom / evergreen |
| S09 | [Trade mission](#s09) | Ages / evergreen |
| S10 | [Unlock mission](#s10) | AdCom / evergreen |
| S11 | [Slow cycles and crit range](#s11) | Ages / architecture-bal-18 |
| S12 | [Free RevRush propaganda ×3](#s12) | AdCom / evergreen |
| S13 | [Purchased RevRush propaganda ×4](#s13) | AdCom / evergreen |
| S14 | [RevRush end crossed during a run](#s14) | AdCom / evergreen |
| S15 | [Custom resource stock target](#s15) | AdCom / evergreen |
| S16 | [Custom generator count target](#s16) | Ages / architecture-bal-18 |
| S17 | [Custom comrade target](#s17) | Ages / evergreen |
| S18 | [Offline → buy → offline](#s18) | AdCom / fuspet-bal-32 |
| S19 | [Best split with real costs](#s19) | Ages / architecture-bal-18 |
| S20 | [Welcome-back ad after an eligible break](#s20) | AdCom / evergreen |
| S21 | [Welcome-back eligibility below thirty minutes](#s21) | Ages / architecture-bal-18 |
| S22 | [Welcome-back ad cap and reset](#s22) | AdCom / evergreen |
| S23 | [Custom propaganda override](#s23) | Ages / evergreen |
| S24 | [Known time-left and tied payouts](#s24) | AdCom / fuspet-bal-32 |

<a id="s01"></a>

## S01 — Short online, one or two tiers

**Measure:** Run a short online period with one or two automated tiers. Record the mission finish if reached, and resource/each-generator gains over the measured few minutes.

**Purchase/reward policy:** No purchases or unexpected rewards.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s02"></a>

## S02 — Long offline, several tiers

**Measure:** Stay away for at least an hour with several automated tiers. Record counts immediately before leaving and immediately after the offline payout; compare deepest-first gains and the mission ETA.

**Purchase/reward policy:** No purchases during the offline period or at its end.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s03"></a>

## S03 — Thirty-minute time warp

**Measure:** Record all counts immediately before and after a 30-minute warp. Use online projection for the simulated duration. Record actual wall-clock timestamps separately; do not apply a welcome-back ad to the warp.

**Purchase/reward policy:** No purchases; apply only the named warp.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s04"></a>

## S04 — Longer time warp

**Measure:** Choose an available warp longer than 30 minutes and record its exact simulated duration. Measure resource and generator gains, including slow tiers. Warps use online growth, even when the preceding session was offline.

**Purchase/reward policy:** No purchases; apply only the named warp.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s05"></a>

## S05 — Deep online chain

**Measure:** Record at least four producing tiers and run online. Measure all end counts and target time, so a factorial or tier-order error cannot hide in the final resource alone.

**Purchase/reward policy:** No purchases or other production changes.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / fuspet-bal-32 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s06"></a>

## S06 — Own mission limited by comrades

**Measure:** Choose an Own mission with all non-comrade costs already affordable. Measure time until enough comrades exist, then record the paid goal purchase and completion timestamp. Compare with Limited by Comrades only.

**Purchase/reward policy:** No purchases while waiting; one exact goal purchase is allowed at the recorded finish.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s07"></a>

## S07 — Own mission with auto-buy

**Measure:** Choose an Own target, keep the game online and buy the deepest owned automated tier as resources/comrades permit. Record unlocks and the mission purchase separately. Measure target completion and every stock spent.

**Purchase/reward policy:** Buy exactly as the tracker’s auto-buy rule prescribes; record every purchase and cost.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s08"></a>

## S08 — Collect resource with existing progress

**Measure:** Choose a Collect resource mission with known existing progress. Record stock and earned progress separately, then measure additional resource earned and the mission finish. Spending must not be mistaken for lost earned progress.

**Purchase/reward policy:** No purchases or rewards during the measured production period.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s09"></a>

## S09 — Trade mission

**Measure:** Record trades already made, exact next trade cost and the remaining mission trades. Measure time to afford/pay those trades, resource subtraction, resulting comrades per second and mission completion.

**Purchase/reward policy:** Only the specified mission trades are allowed.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s10"></a>

## S10 — Unlock mission

**Measure:** Record the preceding industry’s stocks and the exact unlock cost/currency. Measure time until the unlock is affordable, payment and completion; check comrade-cost and resource-cost variants as separate filled records.

**Purchase/reward policy:** Only the final industry unlock is allowed; no generator purchases during the wait.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s11"></a>

## S11 — Slow cycles and crit range

**Measure:** Choose slow automated generators with crits. Record cycle time left and start counts for each repeated run, then compare actual payout/finish with the displayed range. Preserve outliers and repeated observations; one sample alone cannot establish the coverage of a percentile range.

**Purchase/reward policy:** No purchases, ad rewards or card changes.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s12"></a>

## S12 — Free RevRush propaganda ×3

**Measure:** Measure wholly inside a rank-eligible ×3 window with propaganda enabled and no custom override. Capture the event ID, UTC window and free effect, then compare rates, resource gain and mission finish.

**Purchase/reward policy:** No purchases or changes to the premium switch.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s13"></a>

## S13 — Purchased RevRush propaganda ×4

**Measure:** Measure wholly inside the eligible ×4 premium window. Record purchase state and prove the multiplier replaces the free ×3 side rather than stacking. Capture the same counts/levels used by the tracker.

**Purchase/reward policy:** Only the already-purchased RevRush is selected; no generator purchases.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s14"></a>

## S14 — RevRush end crossed during a run

**Measure:** Start before the rush ends and finish after it. Record both rates and the precise boundary. Ordinary ETA and Planner currently hold the starting multiplier; record the game observation and visible warning as a known-limit case, not a claim that the estimate models the boundary.

**Purchase/reward policy:** No purchases, card changes or custom override.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s15"></a>

## S15 — Custom resource stock target

**Measure:** In Production → Custom Objective select an industry resource stock amount. Record starting stock and measure time until the target is owned. Compare with Collect earned progress to ensure these distinct goals are not mixed.

**Purchase/reward policy:** No purchases or other resource sources.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s16"></a>

## S16 — Custom generator count target

**Measure:** Select a generator count objective and record the target, owned count and every required resource/comrade/lower-generator cost. Measure affordability and actual purchase/target time separately.

**Purchase/reward policy:** One chosen target purchase at affordability, or explicitly enabled auto-buy; record which.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s17"></a>

## S17 — Custom comrade target

**Measure:** Choose comrades as the custom target. Record starting comrades and the fixed trade-derived rate. Measure the time to the target; industry production must not substitute for comrades or change the goal.

**Purchase/reward policy:** No purchases, trades or welcome-back ads during the basic run.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s18"></a>

## S18 — Offline → buy → offline

**Measure:** Record two offline durations and the selected buy-up-to-count or buy-max-deepest action. At the first log-in, capture counts before purchase, all paid costs, counts after purchase and optional ad; then record the second payout. Compare every step end state.

**Purchase/reward policy:** Only the planned end-of-segment purchase is allowed.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / fuspet-bal-32 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s19"></a>

## S19 — Best split with real costs

**Measure:** Record total time, number of log-ins, chosen mode/end action and the concrete found schedule. Each gap, including the final one, must be at least 30 minutes. Measure the target finish and end counts; compare an equal-split control from equivalent starting inputs without claiming global optimality.

**Purchase/reward policy:** Only the found plan’s log-in purchases/opted-in ads are allowed.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s20"></a>

## S20 — Welcome-back ad after an eligible break

**Measure:** Use a break of at least 30 minutes and the actual balance minimum. Record current in-game session, multiplier, watched counter and reset phase. Capture comrades before the ad and after it to validate the selected multiplier × earned-comrades formula independently.

**Purchase/reward policy:** No purchases; only the explicitly selected welcome-back ad is allowed.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s21"></a>

## S21 — Welcome-back eligibility below thirty minutes

**Measure:** Record a break shorter than 30 minutes and whether the game offers a welcome-back bonus. Compare the no-bonus Planner result; record any contrary game behavior rather than inferring eligibility from a timer name.

**Purchase/reward policy:** No purchases and no reward accepted without recording it.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / architecture-bal-18 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s22"></a>

## S22 — Welcome-back ad cap and reset

**Measure:** Record the current session, daily count, exact reset phase and consecutive eligible breaks across a cap/reset boundary. Measure whether/when the ad is offered and each comrade bonus. This validates the manual-session/reset assumption; do not infer streak progression.

**Purchase/reward policy:** Only named welcome-back ads at planned log-ins are allowed.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s23"></a>

## S23 — Custom propaganda override

**Measure:** Record the exact custom propaganda value and the in-game effect it stands for. Measure production with the override, then with the boost switched off. Where a rush is active, confirm the custom value is an override rather than a stacked multiplier.

**Purchase/reward policy:** No purchases or other production changes.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | Ages / evergreen |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

<a id="s24"></a>

## S24 — Known time-left and tied payouts

**Measure:** Record cycle time left for slow owned tiers, including a tied payout when possible. Measure the order and resulting counts at the tie, then the mission finish. Reopen the tracker during a separate control to verify the saved absolute cycle end expires without restarting a cycle.

**Purchase/reward policy:** No purchases, ads or card changes.

| Record | In-game value / evidence |
|---|---|
| Reference game / balance | AdCom / fuspet-bal-32 |
| Actual balance ID / data version / frozen input location | |
| Event UTC start/end / current rank / AB groups | |
| Mission ID / condition / threshold, or custom objective and target | |
| Starting resource stock / earned mission progress | |
| Starting generator counts (every tier, shallow to deep) | |
| Researcher IDs and levels / crit chance and multiplier | |
| Propaganda on/off / multiplier / custom override | |
| Starting comrades / comrades per second | |
| Trades already made / next cost / comrades per trade | |
| Cycle time left for each relevant tier | |
| UTC/local start and finish / screenshot clock references | |
| Tracker mode / auto-buy / comrades-only / calculation instant | |
| Warp duration, or segment stops/actions, or best-split constraints | |
| RevRush event ID / UTC window / free or purchased effects | |
| Welcome-back session / multiplier / ads watched / reset phase | |
| Purchases: timestamp, quantity and every stock paid | |
| Other rewards/input changes, with timestamps | |
| In-game result: finish time, resource/generator/comrade end counts | |
| Tracker result / displayed range / known-limit warning | |
| Difference / independently justified measurement tolerance | |

## Turning a filled worksheet into a test

1. Keep the scenario ID, dated observations and clock screenshots. Record the actual balance version and freeze only the relevant inputs: generator costs/unlocks/output, researcher effects, trade costs, goal and any window/bonus configuration. Do not fetch changing live data for a stored expected result.
2. Store player-entered counts/levels/options and independently observed end state/finish as a fixture. Every expected numerical value must come from the recorded game observation or a separately justified rule, with provenance. Never capture the current engine’s output as its own oracle and never use a historical branch as a dependency.
3. Add a unit case against the shared engine, with one assertion per material stock/cost/finish and a documented tolerance for clock resolution, rounding and stochastic behavior. For random outcomes preserve repeated evidence and an appropriate independently supported range; do not fabricate a random seed from an in-game screenshot.
4. A known unsupported behavior (future RevRush boundaries, automatic session progression or carried Planner cycle/crit state) remains explicitly marked until the engine supports it. Keep its observation for later validation; do not assert an inaccurate estimate as the expected game behavior.
5. For UI regressions add a focused browser check using the same saved counts/configuration. Keep all data under the tracker’s v2 prefix and preserve the basic/intermediate/advanced separation. No deployment or production save migration is part of recording a scenario.
