## Planner layout (23 December 2026)

From the owner's test of the Planner: boxes sat wherever they fitted, and nothing said whether `xx:xx` is hh:mm or mm:ss. Approved from a mockup ("Build it"). The calculations do not change.

1. Each step has two rows in fixed columns: "Play [mode] [for a set time / until I have] [number] [thing]" and "Then [action] [number] [thing]". Numbers and things always sit in the same columns. Phones stack the same order in two columns.
2. Planner times read `8:30` as hours:minutes (`8:30:00` still works). A line under every Planner time box spells out how it was read, or gives both formats when it cannot be read.
3. The same time box for Total time and Time until ad reset, with fixed rows in both sections.
4. One answer at a time: while the Planner is open its "Run plan" button replaces Calculate and the ordinary ETA is hidden (not deleted). It returns when the Planner closes.
5. The limits paragraph moves into a help bubble.
6. The calculator's "Time left" keeps `5:30` as minutes:seconds, like the game's timers, and says so in words while such a time is typed.

## Round 9: last fixes before release (26 November 2026)

From the owner's review of Round 8. No open questions; each item is the owner's exact instruction.

1. Schedule calendar: the red border marks every day of the event running now, not only today.
2. Researcher rarity and game description (e.g. "Speeds up Coblins by 3x/9x/27x/...") also appear for each new researcher in a rank's Details, and in the Reference Scripted capsule table's researcher cells. That text is left-aligned.
3. Game View generator details: the "Custom objective" link sits inside the centred details container.
4. Future-mission confirmation: title "Mark all missions up to this as complete?"; text "This completes the N missions before and including [mission]." where N counts the chosen mission too; the action now completes the chosen mission as well.
5. Reference: "Max stacked frees" rows leave Timers. The Capsules tab's free capsule cycle box moves its current explanation into a `?`: "Free capsules appear in this order and then loop around to the beginning. The first free capsule is always a scripted capsule and is not listed here." It gains the sentence "You can stack up to N free capsules at once (M with [game's Supreme Pass name].)", without the brackets where the pass adds none.
6. Airdrops never start before rank 2, in any mode (Motherland rank 1 showed airdrop rewards the game never gives). Hard-coded in the airdrop start rank, so the Airdrops tab and the science sources follow it.
7. Date ranges with time left drop the bullet: "Nov 26, 9:00 AM – Dec 3, 8:59 AM (6d 14h 41m 29s left)". In the event banner the time left goes on its own line instead.
8. Reward amounts have no trailing "x" for science, dark science and gold; every other reward keeps "{icon} {number}x".
9. Tests updated; typecheck, units, build and the full browser suite; record in `NEW_TRACKER_PROGRESS.md`; commit; ask before fast-forwarding `new-tracker`.

## Round 8: standardising the pages before release (26 November 2026)

From the owner's review of the local build on 26 November. Global hints (shown once on every page, then only on Help) come after this round, once every page follows the same pattern. Answers to the questions at the end are recorded under them before building.

### Shared pattern
1. Every main page starts with the same header: an `h1` and a `HelpTip`, as Production and Reference already do. Game View and Missions get one.
2. Every `HelpTip` ends with a "More help…" link to its topic on the Help page (`?view=help#topic`).
3. Help is its own page, separate from Settings and the game pages. The Missions "How to use" card moves into Help as a "Using the Missions page" section, and the card is removed.

### Game View
4. Page order: header, Active Missions (with its heading), Resources, then comrades, science and gold, then Boosts, then Generators.
5. Generator rows: the picture and the count box use the phone sizes on every width (desktop is too small today).
6. Boosts gets a "Boosts" heading. The propaganda button keeps its size and is centred vertically beside the RevRush box instead of stretching to its height.
7. Active Missions, Resources and Generators each get a `HelpTip`. Active Missions and Resources hold the Help placeholder marker for now. Generators always shows: "Generator progress bars do not update values; only manual updating is supported." That replaces the conditional note (the crit note stays).
8. The automator card popover shows the researcher's game description under its name (for example, "Trading Beast Tracks grants 3x/6x/12x/... Comrades").
9. The event banner's dates gain " • (time left)", in the same date format.

### RevRush
10. The effect text already comes from the game: each feed entry gives a localisation key that is looked up in the balance's own text, with tags removed. Nothing is invented.
11. Remove the "Revolutionary Rush" label, the collapsible Effects section, the "Premium purchased" checkbox and the rank labels.
12. One block per active RevRush: the game's title, then the dates in the banner's format followed by " • (time left)", then:
    - the standard effect: a checkbox that is always ticked and disabled, with the text always in the normal colour;
    - the premium effect: a checkbox the player can tick, text in the normal colour when ticked and muted when not, ending with "(Premium)".
12a. AdVenture Ages has no RevRushes: its box says "There are no RevRushes in this game.", the tracker doesn't ask the server for an Ages schedule, and no RevRush effect is ever applied in Ages (owner, 26 November).
13. Calculation is unchanged: premium effects apply only when ticked, and the game's rank conditions still decide whether an effect applies.

### Missions
14. When every mission is complete, Current says "All missions complete!", or "All missions complete, cheater!" in an event.
15. Completed rank groups in events also get the Details button.
16. Details panel: "**Missions:** N" first; "Completion Reward(s)"; "First Free Capsule" laid out like the Capsules table's rewards; new researchers shown as picture and name, as in the Scripted table.
17. Researcher popover: "First guaranteed: Rank N" becomes "First guaranteed at Rank N" (same pattern for the first free capsule).

### Production
18. Remove the custom propaganda value. A saved custom value is ignored from now on.
19. Researchers tab: every card in the balance, including science, gold and trade cards. Cards that don't change production can still have their level set and saved. Trades keeps its trade cards.
20. Trades: add space between the trades and the trade researchers.
21. Scripted capsules: researcher text centred.
22. Custom Objective: see answer 1.

### Reference
23. Overview → Timers: "Free warp cooldown"; "Time between free capsules"; "Max stacked frees" and "Max stacked frees (Supreme Pass)" as separate rows with just the number; "Airdrop cycle cooldown" and "Ad cycle cooldown" move here. The "Airdrop cycles" box and its "First airdrops" row are removed.
24. Overview → Airdrops becomes a table: icon (every resource icon for random resources), name, ad (tick or blank), weight (percentage only).
25. Airdrops tab: comrades icon instead of gold; times use the calculator's clock format (`getEta`).
26. Scripted: the researcher's rarity in muted text under its name.

### Schedule
27. Only the current event has the red border, always. The selected event may have the red background whatever it is. (Today the border follows the selected day.)

### Settings
28. Order: Help; Theme; Save Management (Export and Import on one row, the delete buttons on the next); About (GitHub · Privacy · Terms on one line, © below); Debug (title ID and version such as `6bf5@6.59`, leaderboard status with its event count, RevRush status with its entry count, build number).

### Checks
29. Update unit and browser tests to the new text and layout. Phone and desktop screenshots of each changed page. Typecheck, unit tests, build and the full browser suite pass. Record the round in `NEW_TRACKER_PROGRESS.md`, commit on the session branch, and ask before fast-forwarding `new-tracker`.

### Owner answers (26 November)
1. **Custom Objective:** keep the tab, replace the dropdown with a searchable picker grouped by industry with icons, and add a "Custom objective" link in each generator's details that opens the tab with that generator chosen.
2. **RevRush:** all standard effects first, one per line, then all premium effects. One premium checkbox per RevRush, as in the game. When none is active, one line: "Next RevRush starts in …".
3. **Schedule:** the current event is the one running now, whatever the tracker is showing.
4. **Help:** its own page at `?view=help`, without the event banner, with no game tab highlighted and with a Back link; reached from Settings and every "More help…" link. Help gains placeholder topics for Game View, Production and Reference so every page's "More help…" has a target.

## Public beta G: deferred in-game calculation scenarios (21 November 2026)

The owner defers all in-game values. Missing measurements are not a blocker; do not invent them or generate expected results from the current engine.

1. Add `tests/scenarios/README.md` with a numbered coverage index and one copyable recording table per scenario. Each includes an explicit game/balance context, mission/objective slot, every generator count, researcher IDs/levels, propaganda/custom boost, comrades/rate, trades, cycle/time data and an empty observed-result slot. Use known available balances for examples, recording exact version/event scope in the blank fields; the owner may substitute a comparable live event when measuring.
2. Cover short online, long offline, 30-minute/longer warps, four-plus-tier chains, Own limited by comrades and auto-buy, Collect/trade/unlock, Motherland and events for both titles, crit ranges, free/premium propaganda and crossing windows, resource/generator/comrade custom targets, offline-buy-offline, best split and welcome-back bonus eligibility/cap/reset. Specify purchases only in scenarios that need them; all others prohibit purchases and unexpected rewards.
3. Require timestamps in screenshots, start/end stocks and purchases paid, no hidden resource sources, and exact ad/session state. Separate stipulated scenario durations/multipliers from empty observed values. Describe converting a filled worksheet into an independent fixture with frozen inputs, expected measurements and justified uncertainty, with no legacy/history dependence or generated oracle.
4. No runtime change or implementation-mirroring test for this documentation-only work. Run all four required checks on the completed branch, verify the coverage/empty slots manually, record the final workstream matrix, owner-only blockers/deferred input and counts in progress, commit G and report branch/last commit. Nothing is pushed/deployed or fast-forwarded.

## Public beta E: Markdown Help and developer documentation (21 November 2026)

The owner writes all Help prose. Choose the handoff's `?view=help` option, linked from existing Settings, to keep the primary navigation density unchanged. No new modal.

1. Create thirteen ordered topic Markdown files (getting started; missions/ranks/jumping; basic calculator; Custom Objective; Planner; trades; researchers; capsules/sources; airdrops; RevRush; leaderboard; saves/privacy/reset; FAQ). Each contains only a heading and the identical `OWNER_HELP_PLACEHOLDER` marker. Render with a pinned Markdown package, keep raw HTML disabled, style placeholders deliberately and add an accessible topic index. Lazy-load Help so Markdown rendering does not inflate the ordinary calculator entry bundle.
2. Add a content invariant test (all topics, exactly one marker, no accidental authored prose), plus phone/desktop browser checks for direct navigation, Settings link, index anchors, deliberate placeholder styling and overflow. Document how the owner replaces each marker with Markdown, with no code edits.
3. Rewrite README around the actual React/Vite/TypeScript/Zustand/Worker/Express stack, Node requirements, assets, npm/local Docker setup, exact environment-variable inventory (names only for private services), test stubs, all four checks, separate beta deployment, architecture map, local saves, admin auth, RevRush/timing/Planner/scenarios and retained contributor/license credits. Remove legacy UI guidance, unsafe unprotected update/import examples, obsolete architecture claims and fixed data versions. Mark unused device env settings explicitly.
4. Repair the Docker build context discovered while checking the instructions: vite.config.ts imports scripts/admin-stub.ts but Docker currently omits scripts/. Copy the build-only scripts and verify a clean build using exactly Docker's frontend COPY inputs in a temporary directory, without building/restarting any owner's container. Keep stubs disabled in production; importing a plugin factory alone does not enable it.
5. Update the active deployment/running guidance in the progress file to reflect protected admin and removed `/api/import`, retain historical entries, run typecheck/full units/build/full browsers, inspect both Help widths, record counts/judgements and commit E. Help prose remains intentionally pending owner authorship, not a blocker for the requested placeholder page.

## Public beta D: Custom Objective and the Planner (21 November 2026)

Owner decisions are final: Production → Custom Objective; any industry resource, comrades or generator count, never science/gold; Planner inside every calculator's Options as a collapsed “For power users” section; no new modal; best split has at least 30 minutes between log-ins.

1. Add a pure balance-ordered objective catalogue and temporary ResourceQuantity missions. Scope-save the selected objective and amount in v2 plans. Reuse MissionCalculator, shared form/research/trade inputs, time-left/options and per-objective results. Add explicit comrades goals and use the first industry only as its calculator input context. Preserve the normal mission UI and add a browser assertion for its original tabs/fields and hidden advanced rows.
2. Implement a pure ordered-segment engine on the existing online/offline production functions. Duration or target stops; end actions do nothing, buy up to a chosen count, or buy max of the deepest owned automated generator. Validate inputs and unlock conditions, cap purchases by every resource/comrade/lower-generator cost, subtract payment and never buy during offline production. Preserve earned progress when spending. Report each end state, actual purchases and earliest target time; offline targets are credited at the log-in payout. Use expected production rather than stochastic cycle ranges and label this limit.
3. WelcomeBackAdWatchData exists (FatigueTime, AdsPerDay, Sessions/Multiplier, SessionLength). Make each offline ad opt-in, select the player's actual session from balance data, accept already-watched ads and time until reset, and cap/reset the counter. Calculate an explicitly labelled bonus using the selected balance multiplier on comrades earned during an eligible break. Do not infer session/streak progression from undocumented field names; document and expose that assumption for the owner's scenario check.
4. Add a separate Planner Worker and typed request/result boundary. Planner rows stay inline inside Options, collapsed on every fresh calculator opening. When open, Calculate runs the plan; when closed it runs the ordinary ETA. Save draft configurations, not advanced visibility, per mission/objective in v2 plans. Inputs remain shared. Reject malformed imported plan configurations with a safe draft fallback.
5. Best split takes total duration and number of log-ins, generates a deterministic bounded search with ≥1800-second segments, evaluates real purchases/bonuses, and shows the best plan found plus its search resolution/limit. Include equal and skewed starts and coordinate refinement; make no claim of mathematical global optimality. Rank completed candidates by first finish, otherwise by remaining ETA after the planned final log-in. Limit search size and run it off the UI thread.
6. Record RevRush window changes within segments as an explicit known limit (handoff permits this), linking the ordinary calculation note to the Planner section. The Planner uses the current multiplier consistently. Explain each tier in one line; E supplies owner-authored Help placeholders.
7. Unit-test all objective kinds, ordered projections, real cost payment, lower-generator/comrade constraints, unlocks, target stops, offline no-buy, bonus eligibility/caps/reset, optimizer gap/total/purchase behavior and malformed configurations. Browser-test normal UI isolation, all objective kinds, saved counts/targets/plans, collapsed behavior and plan results at phone/desktop widths. Inspect layouts, run typecheck/full units/build/full browsers, update progress/counts and commit the workstream (small intermediate commits allowed).

<!-- The plan history for the new tracker. Newest section first: add each new plan as a new top section, below this note. Moved here from ~/.claude/plans/rosy-plotting-flute.md on 21 November 2026 so every agent can read and write it inside the repo. -->

# Public beta C: RevRush windows and effects (21 November 2026)

1. Research confirmed the configured feed returns 21 enabled catalog entries, with windows September–December 2026. `isActive` is not a wall-clock check: the domain must compare start/end instants. A sanitized research copy exists only in /tmp; commit a trimmed response with all URL-like fields/values and token values removed, and a guard test that reports a generic failure without printing a token.
2. Add server/revrush client/parser/cache/routes. Reuse the leaderboard client's bounded/rate-limited transport with API_URL_REVRUSH and API_GCLOUD_TOKEN_REVRUSH only. Obtain the exact current version from asset status, request /<version>/event, cache clean events ten minutes per title/version and coalesce in-flight requests. Validate title/version; missing configuration/upstream failure returns an unavailable empty list without private details. Add REVRUSH_STUB for Vite browser tests; production has no fake feed.
3. Normalize only safe fields: identity/name, placement, start/end, catalog enabled flag, localized title/icon, and free/premium modification pairs with rank conditions and simple overrides. Resolve a pair to premium only when bought; retain unpaired free effects. Unknown enable conditions fail closed. Apply active eligible effects in a deterministic order. Never stack EXAD6 and EX210 as two boosts: they are alternative propaganda experiments, not multiplicative bonuses.
4. Derive a modified balance from the raw balance so all existing readers agree: propaganda experiment values; FreeGachaData timer; Time Warp ad cooldown; and supported airdrop ID overrides (ad flag/count/weight/reward D). This automatically reaches calculators, Game View, Collect Cards/Science sources and Reference. A per-game, per-RevRush purchased switch persists in H's premiumRushes. Show other effects in the game's localized words, with Premium and rank requirements. Do not invent mechanics for unrequested premium effects.
5. Load/refresh the feed into the session and refresh effects at window/rank/premium changes without writing saves on ticks. LTE effects apply automatically only to the selected running scheduled event, not a historical/future event or an unscheduled balance preview. Add an active/next RevRush panel in Game View with game wording, Starts/Ends countdown and inline details. Add custom propaganda input in a small existing-style popover; it explicitly overrides the normal/window multiplier and uses the shared number format.
6. Calculator results state which production multiplier was used and identify crossing a window boundary. Hold the current multiplier for an ordinary ETA and clearly record that limitation; D's Planner will link from this note, with boundary behavior either modeled there or documented as the handoff allows. Do not silently claim a window-crossing result is exact.
7. Unit-test parsing, cache/in-flight/version/header/error handling directly against Express; domain-test placement, UTC boundaries, rank gates, premium choice, non-stacking propaganda, source/reference changes and input immutability. Browser-test real visible boost effects with route fixtures plus premium persistence and custom multiplier. Run all four checks, inspect both widths, update docs/progress and commit C. The owner still decides any premium mechanics beyond the enumerated effects; complete the specified set and record that separate question without stopping.

# Public beta F: remembered calculator inputs and timing (21 November 2026)

1. Measure deep-chain offline calculations with long ETAs and known-cycle ranges before enabling automatic work. Use the live AdCom/Ages balances, record durations outside the repo, retain meaningful finite-result assertions, and choose a debounce only if the measured worst case is suitable. If it is slow, keep manual Calculate and record the measured fallback.
2. Remove hidden Import Counts, its helper/note and unused formatting plumbing. Keep the engine's pure projection helper for D. Typed counts are never projected forward automatically.
3. Persist per-scope calculator mode/auto-buy/comrade-limit options in H's v2 calculator field. Persist cycle fields as UTC end instants at the moment valid time-left text is entered. On reopening, show remaining time; expire and clear a field after its end. Do not turn time passage into an input edit or automatically project generator stocks.
4. Save each mission's result with finish time, submission instant, normalized input fingerprint and range. Show its remaining ETA, finish timestamp, calculated timestamp and changed-input notice when reopened. Counts remain as typed. Preserve valid saved ETAs after input edits and after event end; an expired ETA says Complete?, completion deletes its ETA/result, undo does not restore them. Finishes after the event end are explicitly identified. Times outside JavaScript Date range can be displayed as durations but cannot be persisted as finish timestamps.
5. If profiling permits, debounce only the visible calculator after input edits, using the existing Web Worker. Invalidate stale in-flight responses; keep the Calculate button. Do not compute other missions or mark list rows stale. Invalid edits do not replace the prior result; a new completed calculation is authoritative for its mission.
6. Make bulk completions record the action's current instant for newly completed missions, retaining earlier completion times. Add docs/timing.md listing every saved timestamp, setter/reader, location, UTC handling, expiry and event-end behavior. These rules preserve the handoff's countdown and bulk-completion intent without new owner decisions.
7. Unit-test timestamp bounds, cycle expiry, fingerprints and completion cleanup. Browser-test option/count persistence, reopening/results, changed-input handling, visible-only debouncing and completed ETA removal. Run all four checks, inspect phone/desktop calculator layouts, update progress and commit F separately.

# Public beta H: versioned local saves (21 November 2026)

1. Introduce validated v2 settings, AdCom and Ages documents, each with schemaVersion and updatedAt. Each game contains its Motherland scope and every event scope (event end time is the stable identity), with consistent completed IDs, completion times, form values, mission progress, selected industry, ETAs, calculator preferences, cycle end times, results and plans. All localStorage access remains inside storage modules; remove the store's direct playerId read.
2. Isolate old-key recognition and conversion in a migration module. Prefer prefixed values over unprefixed values. Read every key family, all Motherland ETA ranks, retired tracker keys and the shared leaderboard ID (copy its value but leave that other tool's key). Normalize old custom researcher levels to zero and preserve explicit propaganda off. Write all three documents, read them back, validate and compare them before deleting any old tracker key. On a mid-write/read failure restore preexisting v2 values, retain all old keys, continue using old-format persistence for this session, and retry next load. Never run this on the live domain during this run.
3. Validate reads and imports deeply, reject unsafe keys, non-finite/invalid values and unsupported versions. Recover a corrupt primary from a valid backup and notify the player. Failed storage keeps session state usable without throwing. Keep the previous validated good document as backup after a verified successful write.
4. Enforce the 1 MiB UTF-8 limit per game by removing the oldest ended events only; protect Motherland and active/future events. Notify on trimming. Keep full backups for documents up to 512 KiB; omit larger backups so three documents do not approach browser quota as closely. Measure UTF-8 payload and conservative UTF-16 storage cost; document the choice and test exact boundaries.
5. Add Settings export/download and inline import preview with explicit Replace saves/Cancel confirmation inside the existing sheet (no new modal). Import validates every document before writing; read back and verify the replacement, rolling back on failure. Reset uses only v2 keys after migration. Remove the obsolete /api/import endpoint.
6. Migrate store reads and writes to typed settings/game/scope operations, preserving preview isolation and other tools' data. Add migration fixtures for every key type, precedence, failure halfway through, retry, corrupt backups, import transactions, quota failure, trimming, and session-only storage. Add browser tests for migration cleanup, reload, export/import and notices. The owner's actual save export is unavailable: synthetic fixtures and existing saved-game browser fixtures cover implementation; real-save validation remains explicitly waiting on the owner.
7. Run all four checks, inspect Settings at phone/desktop widths, update progress and commit H separately. No deploy, no production-domain browser access and no Docker restart.

# Public beta B: private data administration (21 November 2026)

1. Replace the copied Bootstrap page with a separate React/Vite admin entry, shared fonts/tokens, an unauthenticated sign-in screen, and an authenticated status/update page. Keep admin code outside the public application's import graph. No modal.
2. Add server/admin with one requireAdmin middleware for status and updates. Use Discord authorization-code OAuth (identify only), a one-use state nonce bound to a signed httpOnly cookie, a signed one-hour session, an allowlist checked on every request, and CSRF protection for writes. No tokens persist in the browser or logs.
3. Configuration names: DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_REDIRECT_URI, ADMIN_DISCORD_IDS (comma-separated Discord user IDs), ADMIN_SESSION_SECRET (at least 32 characters). The callback is /api/admin/auth/callback beneath the site's mount path; the exact registered URI is configured per deployment. All five are missing locally; that blocks live sign-in only.
4. Rate-limit OAuth and updates separately. Use bounded upstream requests and generic errors. Preserve title/version/password/allow-downgrade updating; show working, background-timeout and failure states, and refresh status afterwards. The asset password remains an input for the asset server, separate from Discord authorization.
5. Add ADMIN_STUB only in the Vite test configuration. Exercise the real Express handlers with an injected OAuth/upstream provider: unauthorized routes, state mismatch/replay, non-admin, cookie tampering/expiry, CSRF, rate limits, update success/failure/timeout and safe errors. Browser tests cover signed-out and signed-in screens, updates, logout, and responsive widths. Document new environment entries now; E will rewrite the complete README.
6. Remove /api/import with H as requested. Run all four checks and inspect phone/desktop admin screenshots. Commit B separately; do not rebuild Docker or enable a fake OAuth provider on the real Express server.

# Public beta A: independent tests (21 November 2026)

1. Run the complete current suite once against legacy; record counts, diagnostics and all accepted differences. Server tests bind localhost, so run them with approved network access as well as Playwright.
2. Replace the ten comparison files and the projection comparison with small, self-contained regression cases. Retain existing analytic engine and domain tests, and add explicit expectations covering formatting, localization, assets, research, trades, reference values, schedule boundaries and mission views. Do not embed or execute legacy code.
3. Freeze the Missions and Ranks used by the stored mission traces; replay them without external asset availability or capture/hash-update instructions. Preserve the intentional jump divergence and verify its replacement rule over live balances.
4. Move live-data loading into a test-only helper with no history dependency. Add live balance invariants for mission identity, ordering, partitions, save/reload and rank progression. Missing live assets must be reported rather than silently weakening the frozen regression suite.
5. Remove the legacy harness, capture script and package command; update developer comments and the progress log.
6. Run typecheck, units, build and both browser widths. Copy the working tree to a temporary history-free repository with only this branch, install dependencies, and repeat every check with explicit assets data and PW_PORT=5211. Do not change or restart Docker. Commit A separately.

# Round 7: Game View, mission page rewards, trades, Reference scripted (21 November)

## Owner's requests and how each is built
**Game View**
1. The active resource shows its name to the right of its icon: the resource's plural name only (`resource.<id>.plural`), not the industry name or description. Truncated on phones so the field keeps its room.
2. The generator details panel (opened from "Cowboys - Tier 1", and the same panel on the calculator and Production) is only as wide as its content needs without wrapping, centred. The description quote is centred, muted and italic, as the researcher quote is in its popup.
3. The automator card popup reads "Level x / y".

**Mission page**
4. Upgrade Cards and Spend Science say "There is no calculator for this kind of mission."
5. "Locked until it reaches Current" becomes "Upcoming".
6. Rewards: a random capsule reads its name as text ("Plastic Capsule"); the large picture stays. A scripted capsule drops the "Scripted [icon]:" lead-in and lists its rewards (gold, science, trophies, then each researcher with its own portrait). Tapping a researcher opens the researcher popup (the one the portrait opens on researcher cards: name, unlock rank, first guaranteed, quote), now a shared component. `describeReward` stays as it is for the legacy comparison; the page builds its own list.

**Trades**
7. "1 Comrade per second": the singular name when the rate is exactly 1, in the calculator and on the Trades tab and Game View.
8. In the calculator's Generators tab, the number comes before "Comrades per second" (owner's correction: the line stays under the comrades field).

**Reference**
9. Scripted, by capsule: each reward is a tile, a larger picture with "3x" and the name under it; researcher tiles open the researcher popup. No capsule name under the source. "First Free Capsule".
10. Scripted, by researcher: portraits at the generator panel's automator size (80px tall). "· Rank x" lines up with its label.
11. Free capsule cycle: its own full-width box, each capsule with its place number under it.
12. Overview: the airdrop types and the airdrop cycles (primary cycle, ad cycle, first airdrops) in separate boxes.

## Tests
Browser tests for the texts and behaviour that change (no-calculator text, Upcoming, capsule text, scripted rewards and the researcher popup, Level x / y, singular comrade, cps order, cycle numbers, separate airdrop boxes, the panel fitting its content). Existing tests updated where wording changed.

# Collect Cards and Collect Science: the source hub (21 November, part B built while the owner was away)

## Context

Part B of "More mission calculators and the Reference tab" below. The owner decided on 9 November: no time estimate and no free-capsule estimate; a hub of what each source gives at the player's current rank. Research findings, read only:
- **Missions:** Collect Cards is `ResearcherCardsEarnedSinceSubscription` (ConditionId always `any`, 478 in AdCom); Collect Science is `ResourcesEarnedSinceSubscription` on `scientist` (Motherland) or `darkscience` (events). Motherland rank 6 has both: M0041 "Collect 20 cards" and M0036 "Collect 125 science".
- **Rank rows** describe reaching that rank: rank 1 has no reward and `Missions: 0`, rank 2's `RewardId` is `sc_r01`. So the next rank-up gives `Ranks[rank].RewardId` (the next row): `sc_r01`–`sc_r09` up to rank 10, then `rankup`. The Scripted tab labels these "Completing Rank N", which looks one rank off (left for the owner).
- **Event rank rewards** (`LteMilestones`) are Motherland items (Wood capsules, `scientist`, rare cards), so they never count towards an event's own missions. Events' own rank rows have no reward.
- **Science airdrops:** the `SoftCurrency` airdrops from Alyce's formula (as on the Airdrops tab). Every rank also has `AirDropScience` next to `AirDropRankUpCoolDown`; the old tracker never used it and its meaning is unconfirmed.
- **Science ads:** events with a "Dark Science" ad (`Ads`, reward `VirtualCurrency SC`, `ViewLimit` per `ResetValue` hours) give `AdWatchScience` of the rank. Motherland has neither.

## Plan
1. **Domain** (`client/src/domain/missionSources.ts`, pure, unit tested):
   - `sourceHubKind(mission)`: `cards`, `science` or null. `hasCalculator` does not change, so the calculator badge and the legacy comparison stay as they are.
   - `missionSources(ctx, board, mission, levels)`, at `rankProgress(board).rank`, reusing `capsuleRows` (boosts included) so every number matches the Capsules tab:
     - **Missions still to come in this rank**, other than the one on screen: grouped by reward, in mission order. Scripted capsules give their fixed cards or science; random capsules their contents at this rank; science rewards their amount. With a total.
     - **Next rank-up:** the next rank row's reward (scripted or `rankup`); none at the last rank or in events.
     - **Free capsules:** each type in the free cycle, in the balance's capsule order, with its share of the cycle ("19 of 24"), plus the time between frees and the stack.
     - **Spec Ops** (`operation`) and the **Premium** capsules at this rank.
     - **Science only:** the science airdrops (ad or not, ads per cycle, ad cycle length), the rank's `AirDropScience` shown as unconfirmed, and the science ad.
   - Amounts are ranges (cards are a single number, science min–max). Scripted capsules get no boosts (their contents are fixed).
2. **Page:** the mission page shows a "Sources" section instead of the Calculator for these missions, built from the Reference tab's helpers (`box`, `IconLabel`, `formatAmount`, "{icon} {number}x"). Mission progress reads the typed progress Game View saves, with what is left. No ETA.
3. **Tests:** unit tests for each source on small balances and on the real Motherland numbers; a browser test on M0041 and M0036 at rank 6; the calculator spec's Upgrade Cards test still passes (M0005 keeps no calculator).

## Left out on purpose
- Event milestone rewards (they are Motherland items), and the first free capsule's script (only the first free of an event).
- Daily Directives, store capsules, card-to-science conversion of maxed cards: not asked for.

# Round 6: jump to rank, researcher spacing, leaderboard for past events, reward format, Ages history (9 November)

## Context

Owner feedback sent while the Reference tab was being finished. Findings, read only:
- **Jump to rank:** event rank 1 holds `ActiveMissionCount − 1` extra missions so the player has choices (Potato Export: 5 missions, 3 of which rank you up). Rank progress counts completions: the leftovers stay active into rank 2 and count there. `advanceLteToRank` (a port of legacy) completes every mission of the earlier ranks, so the 2 extras overflow into the target rank. Reproduced: jumping from Rank 1 to Rank 3 shows "Rank 3, 2 of 5 complete".
- **Jump message:** the new wording, "All previous missions will be marked as complete.", is about 52 characters. In the 320px popover at 14px it may still wrap; to be measured.
- **Researcher cards:** the middle column uses `gap-0.5` between name, rarity and effect. The propaganda card still has the old 3:4 box (`h-28`, `pointer-fine:h-24`), and its square art is stretched to fill it.
- **Leaderboard:** the page already knows whether the event is current (`entry.api.live`). Player Rank already shows "—" when it isn't, with no explanation; the Shortboard Rank column and the rank chart still show.
- **Reward formats today:** the leaderboard shows "[icon] 200" for resources and "5x [icon]" for cards; the mission page shows "3x [icon] As You Hitch" and "[icon] 45 Dark Science"; the Reference scripted table shows "[icon] 45 Dark Science" and "[icon] 3x As You Hitch".
- **Global marker:** places under 100 read "#12" (`markerLabel`).
- **Shortboard Place:** reads "Top 0.05%" over the ordinal.
- **Ages history:** the current Ages schedule file starts on 4 November 2023, exactly 3 years back, and the leaderboard API (AdCom's other source) doesn't cover Ages. The `ltehistory` bundles hold only images. The old Ages schedules in `~/code/adcom/DataFiles/AGES_OLD` (versions 1.0 to 1.21) start on 21 September 2020.

## Plan
1. **Jump to rank** (owner to confirm the rule):
   - Recommended: complete exactly as many missions, in mission order, as the earlier ranks need (the sum of their sizes), and no more. The target rank then shows "0 of n", and rank 1's leftovers stay active the way they do when missions are completed one by one.
   - The alternative: keep completing every earlier mission and change the count so the extras don't carry over. That disagrees with the count-based progress the tracker shows everywhere else.
   - The golden traces captured legacy's jump, so their jump steps become a listed deliberate change.
   - A test at every event's every rank: a jump lands on "0 of n".
2. **Jump message:** "All previous missions will be marked as complete." on one line, widening the popover a little or using 13px if 14px wraps. Measured at 360px.
3. **Researcher cards:** more space between name, rarity and effect (about 6px). The propaganda card uses the researcher portrait's box (same size, 4:5), with its square art drawn at its own shape inside.
4. **Leaderboard, when the event is not the current one:**
   - No Rank column in the Shortboard.
   - Player Rank reads "—" with "Only available for current event" under it.
   - No rank distribution chart, and no stats request.
5. **Rewards:** every reward reads "{icon} {number}x": "[icon] 200x", "[card] 5x", "[capsule] 1x".
   - Scope: the leaderboard tables, the mission page's reward, the Upcoming rank details and the Reference scripted table.
   - Where a name follows today, it stays after the number: "[icon] 3x As You Hitch".
6. **Global marker:** places under 100 use the ordinal ("12th"), with a raised suffix as in the tables.
7. **Shortboard Place:** "0.05%" with the ordinal place under it.
8. **Ages history** (owner to choose):
   - Recommended: a one-off script expands the old Ages schedules (AGES_OLD) into a frozen list of past events, from 21 September 2020 until the current file takes over, and adds them to the event list.
   - Where it lives: in the tracker as a static file, or in adcom-assets as part of `schedule.json`.
   - Old events open with the newest balance of their theme, as AdCom's old events already do. Themes that no longer have any balance show in the list but cannot be opened.

## Owner's answers (9 November)
- 1: the recommended fix (complete exactly what the earlier ranks need). 2 to 5: as planned; 5 covers every place a reward shows.
- 8: no action. The owner only wanted to be sure the current data files had no bug.

## Order and verification
Items 2 to 7 are small; 1 and 8 wait for the owner's answers. Unit tests where there is logic (jump counts, reward text, ordinals). Browser tests updated for the changed text. Checked in the browser at phone and desktop widths.

# More mission calculators and the Reference tab (9 November)

## Context

The owner chose the next two features: calculator support for more mission types, and the Reference tab. Research findings, read only:
- **Calculator today:** Own (`ResourceQuantity`), Collect a resource (`ResourcesEarnedSinceSubscription`, except science) and Unlock (`IndustryUnlocked`). The engine solves four goal kinds: earned, resource, comrades and tier (`engine/goals.ts`).
- **Mission counts:**

  | Balance | Trade | Collect Cards | Collect Science | Upgrade Cards | Spend Science |
  |---|---|---|---|---|---|
  | AdCom Motherland | 118 | 139 | 107 | 98 | 65 |
  | An AdCom or Ages event | 1 | 16 | 0 | 10 | 9 |

- **Trades:** `Trades[]` has `CostMultiplier`, `CostExponent` and `MaxLevel` per resource. Events use 500 × 100^n and Motherland Potato 5,000 × 1,000^n, so the last trade is nearly the whole cost. The Trades tab already saves each resource's next-trade cost (`form.Trades.Resource[id].NextCost`) and reads the trade count from it.
- **Capsules:**
  - `GachaLootTable` holds Normal, Premium, Fixed and Scripted capsules. Each rank has `NormalGachaMultiplier` (cards) and `NormalGachaMultiplierScience`; Motherland also has `EpicGachaMultiplier` and points.
  - Free capsules follow `GachaFreeCycle`. Events repeat three Plastic then one Armored; Motherland is mostly Wood, with Stone and Iron. The first free capsule is scripted (`ScriptId`).
  - `FreeGachaData`: one every 2 hours in events (4 hours in Motherland), stacking 2, plus 2 with the Supreme Pass in events.
  - The old tracker computed cards as `CardWeight × NormalGachaMultiplier` and science as `ScienceMin–ScienceMax × NormalGachaMultiplierScience`. It only showed events.
- **Capsule modifiers:** Motherland has 9 researchers of types `GachaCardsPayoutMultiplier`, `GachaSciencePayoutMultiplier` and `GachaResourcePayoutMultiplier`, each targeting one capsule. Examples: Gamgrimm (`RS0087`, more cards from Stone) and Fred De Stone Tyson (`RS0089`). Events have none.
- **Old Balance Information pop-up:** last updated version, 30m warp cooldown, time between frees, frees stack (with the Supreme Pass), propaganda boost, airdrops (type, ad limit, weight, both cycle lengths), golden airdrop price, and packs. Separate pop-ups had Airdrop Tables (by rank, from Alyce's formula), Scripted Capsules (by capsule and by researcher), Capsule Tables (events only), Avatar Unlocks, Help and Keyboard Shortcuts.
- `BALANCE_UPDATE_VERSION` exists only in the old `public/` config files. The new tracker never had it; it goes when `public/` is removed.

## Owner's decisions (9 November)
- **Keep:** 30m warp cooldown, time between frees, frees stack, airdrops as they are.
- **Drop:** balance last updated, the separate propaganda boost line, golden airdrop information.
- **Packs:** leaning towards dropping. Their blitz references are found nowhere else, so dropping them fully may wait until blitz information is added.
- **Provisional:** airdrop tables, and the scripted capsules and researchers tables.
- **Capsules by rank:** becomes a general Capsules tab, with more capsule types and capsule modifiers such as Fred De Stone Tyson and Gamgrimm.
- **Avatars:** not yet.

## Status (9 November)
- A is built and committed (`89f282f`).
- The owner's second set of answers is below; B and C changed.

## Owner's answers, second set (9 November)
- **Collect Cards and Science:** no free capsule estimate. Free capsules are not the most common source of cards, so an estimate from them would mislead. Instead, a hub of how many cards and how much science come from each source. Science includes science airdrops and ads.
- **Upgrade Cards and Spend Science:** no calculator.
- **Reference sub-tabs:** accepted, as a provisional layout rather than a final one.
- **Motherland card rarities:** unknown; the gacha model in the owner's Gold and Goblins calculator (`~/code/GNG/gng-calculator`, `src/client/game/gachaDistribution.ts`) is the candidate.
- **Packs and keyboard shortcuts:** dropped.

## Motherland capsule model (research, 9 November)
- **Gold and Goblins model:**
  - Take the capsule's total cards. For each rarity from the rarest down, expected copies = total ÷ that rarity's weight.
  - The count is that number rounded down, or one more with probability equal to the fraction.
  - Common gets what is left. Gold and Goblins also caps Legendary at 1.
  - It shows each count with its chance, such as "23 (89%) / 22 (11%)".
  - The old tracker's event table used the same rule for `LteRareWeight`.
- **AdCom Motherland capsules** have `RareWeight`, `EpicWeight` and `SupremeWeight`, plus `CardWeight` for the total. The type picks the rank multiplier: Normal `NormalGachaMultiplier`, Premium `PremiumGachaMultiplier`, Epic `EpicGachaMultiplier`.
- **Support for the model:** Diamond has 240 cards and `SupremeWeight` 240, so exactly one Supreme, which matches Diamond's known guaranteed Supreme. Gold gives 160 cards: 32 Rare, 5.33 Epic and 0.1 Supreme expected.
- **Confirmed in game by the owner (9 November, rank 186, boost cards at level 8):**
  - Wood: 601–735 science, 111 researchers, "at least 13 Rares". The model gives 601.97–735.74 science, 111.06 cards and 13.875 Rares.
  - Stone: 1,071–1,309 science, 185 researchers, "at least 37 Rares". The model gives 1,071.63–1,309.77, 185.625 and exactly 37.
  - Present (event-themed Premium): 557 science, 54 Common, 15 Rare, 2 Epic, 1 Supreme. That is 72 cards, as predicted, and every count is a possible outcome.
- **Rules that follow:**
  - Card totals round down: floor(CardWeight × rank multiplier × (1 + cards boost)).
  - Science rounds down at both ends: floor(ScienceMin or ScienceMax × rank science multiplier × (1 + science boost)).
  - Boosts multiply as (1 + value): Gamgrimm's 54.25% at level 8 gives Stone's 185.625.
  - The game words Rares as "at least" the expected count rounded down; the tracker uses the same wording.
- **Events:**
  - Rounding down changes no event card total: across 3,399 event capsule and rank pairs, nearest and down always agree.
  - It does change event science minimums in 350 of them, where the old tracker rounded up. The tracker rounds down everywhere, on the Motherland evidence.
- **Supreme odds settled (owner, 9 November):** a Gift (`present`) screenshot shows 513–567 science, 72 cards, at least 14 Rares and 1 Epic, and a 32% chance of a Supreme. 72 cards means the Premium multiplier is 1.8, so rank 181 or later. 72 ÷ 225 = 32%, so the Supreme weight is used as is, and `SupremeWeightModifier` (1.5) does not change the odds the game shows. The × 1.5 reading gave 21% and the ÷ 1.5 reading 48%. Its use, if any, is unknown. The same holds for the six other capsules with the same weights: pumpkin, potatofactory, supervillain, bamboo, hexathlon and cockatrice.
- **Still open:**
  - `WeightDivider` (10 everywhere) and `SupremeWeightModifier` have no known effect; the tracker ignores both. Read as cards × 10 ÷ weight, it would give a rank 1 Wood capsule 3.75 Rares out of 3 cards.

## A. Trade missions (built)
- **Inputs:**
  - Mission progress: trades made since the mission appeared, typed like Collect progress and shared with Game View's card.
  - The resource's next-trade cost: the same saved field as the Trades tab, so editing either changes both.
- **Calculation:**
  - Trades left: k = threshold − progress.
  - Current trade count: c, read from the next-trade cost.
  - Resource needed: Σ CostMultiplier × CostExponent^(c+i) for i = 0 … k−1.
  - If c + k exceeds `MaxLevel`, the page says the mission can't be completed.
- **Engine:** a `resource` goal of that amount on the trade resource's industry, the same goal an Own-resource mission uses, starting from the resource amount field.
- **Page:** the usual calculator, plus a Trade box showing the next-trade cost field (with the Trades tab's up and down steps), the progress field, trades left, each trade's cost and the total.
- `hasCalculator` gains `TradesSinceSubscription`.
- **Tests:** unit tests for the cost sum and `MaxLevel`; the goal mapping; a browser test of a trade mission page.

## B. Collect Cards and Collect Science: a hub of sources (proposal)
- Shown on the mission page in place of the calculator: where cards (or science) come from at the player's current rank, each source with its amount. No time estimate.
- **Cards, per source:**
  - The current rank's mission rewards still to come: scripted capsules' fixed cards, and random capsules' contents at this rank.
  - The rank-up capsule (Motherland `rankup`; events' rank completion rewards).
  - Free capsules, by cycle position type (Plastic and Armored; Wood, Stone and Iron).
  - Spec Ops (`operation`) and the Premium capsules, at this rank.
- **Science:** the same capsule sources, plus science airdrops (`AirDropScience` at this rank, with the airdrop cycle) and science ads (`AdWatchScience`, or the event's Dark Science ad).
- **Motherland:** amounts include the capsule modifiers at the player's levels.
- Reuses the Capsules tab's capsule maths, so it comes after that tab.

## C. Upgrade Cards and Spend Science: no calculator (owner)
- These missions keep the "no calculator" note.

## D. Reference tab
- **Sub-tabs, like Production:**
  - **Overview:** 30m warp cooldown, time between frees, frees stack (with the Supreme Pass where it adds any). Then airdrops: each type, ads per cycle or non-ad, weight, and the primary and ad cycle lengths.
  - **Airdrops** (provisional): rewards by rank, from the old formula, starting at the rank airdrops begin.
  - **Capsules:** a Gold and Goblins style table (owner, 9 November).
    - One row per capsule type the balance has (Normal, Premium, Fixed, Epic where present), for a chosen rank (the player's current rank by default).
    - Columns: total cards; then one column per rarity (Common, Rare, Epic, Supreme in Motherland; Common and Rare in events); then science, and trophies or points.
    - Every rarity cell lists every possible count with its chance, most first, one per line: "14 (88%) / 13 (12%)". Common has up to four outcomes, as the rarer counts combine. A single certain outcome reads "37 (100%)".
    - A chance under 0.5% gets as many decimals as it needs to show, and its partner gets the same number: "1 (0.28%) / 0 (99.72%)".
    - Totals and science round down (confirmed above). Motherland rows include the capsule boosts at the player's levels.
    - Also on the tab: the free capsule cycle, and the capsule boost researchers with their effect at the player's levels.
    - This replaces Phase 5's "capsule table redesign".
  - **Scripted** (provisional): scripted capsules by capsule and by researcher, as the old pop-up had them.
- **Motherland capsules:** the old tracker never showed them; Phase 5 kept them out "until the evergreen capsule formula is known". Cards and science totals use the same multipliers, but the rarity split (Common, Rare, Epic, Supreme) isn't known (owner to confirm).
- **Provisional:** the sub-tab layout as a whole, as well as the airdrop and scripted tables.
- **Capsule rarities:** the Capsules tab uses the Gold and Goblins model above, confirmed against the owner's Wood, Stone and Gift capsules.
- **Not ported:** packs, keyboard shortcuts, avatars (later), the golden airdrop and the last updated version. Help waits for the owner's own text.

## Order
A (done), then the Reference Overview, Airdrops and Scripted tabs, then Capsules, then B, which reuses the capsule maths. Each is planned in detail, built and reviewed in turn, with the browser checked at phone and desktop widths and both themes.

# Round 5: style fixes, one number format, researcher cards, leaderboard (9 November)

## Context

Owner feedback after the In-Game theme. Research findings, read only:
- **Tab bar scroll:** from 1024px the tabs sit in the header in a `minmax(0,1fr)` column with `overflow-x-auto` (`Header.tsx`). Measured at 1024px: Ages needs 471px of 462px, AdCom 605px of 478px once the Leaderboard tab loads in. At 1280px AdCom fits (734px). So the bar scrolls from 1024px to about 1150px, and the late Leaderboard tab is what tips AdCom over.
- **Input font size:** `inputClass` is `text-base pointer-fine:text-sm`, so 16px on touch screens and 14px with a mouse. The 16px is there on purpose: iOS Safari zooms the page into any focused field under 16px. Round 4 also condensed the Game View stock fields on phones (`[font-stretch:75%]`).
- **Number fields:** five input implementations (`NumberField`, `AmountInput`, the researcher `LevelInput`, the Trades cost input, the rank input). Fields settle into game format only on blur, and `formatAmountText` and `amountText` keep plain digits whenever game rounding would change the number, so `1234567` stays `1234567`. Only generator counts reject fractions, so resources, stocks and comrades accept `12.5`.
- **Mission text:** `describeMission` formats Own and Collect thresholds with `bigNum`, but Spend, Trades, Researchers upgraded and Collect Cards print raw numbers ("Spend Dark Science (1200)").
- **Capsule overflow:** with a mouse `--control` is 32px, but the capsule is 32px plus a 2px ring and 2px offset, 40px in all, so it and its calculator badge stick out of mission rows and Game View mission cards.
- **Upcoming:** the line under "Upcoming" is the first rank group's `border-t`.
- **Shortboard rewards missing:** places 10, 13, 15, 17, 19–23 give `Reward: "Researcher"` (random cards of a rarity, such as 5 Epic). `describeReward` has no case for it and the table drops it. Icons exist: `common/card/card-{common,rare,epic,supreme}.png`.
- **Trophy icon:** `common/trophy.png` exists for both games.
- **Old leaderboard site** (`adcom-leaderboard/public`): places print as `12,345<sup>th</sup>` (`getPositionHTMLFormat`); the move-up row has diagonal stripes (`linear-gradient(315deg, …)`, 50px, #eee light and #333 dark); its chart uses `interaction: { mode: 'index', intersect: false }`, so hovering anywhere in a column shows that rank.
- **Event ranks:** 11 to 31 ranks per event. Division entries already carry `lteRank`.

## 1. Shell
- Tabs move into the header only from 1280px. From 640px to 1279px they stay in the row under the header, sharing its width. No `overflow-x-auto` anywhere, so the bar can never scroll. Browser test: AdCom with the Leaderboard tab has no tab overflow at 640, 1024, 1279 and 1280px.

## 2. Inputs: one look, one number format
- **Width:** no condensed font in any field (drop `font-stretch`). Stock fields lose some side padding so "999.99 AAAAA" still fits at 360px.
- **Size (owner to choose):** 14px everywhere, plus `maximum-scale=1` in the viewport tag on iOS only. iOS then stops zooming into fields but still allows pinch zoom; Android never zooms on focus, so it keeps its tag. Alternative: keep 16px on touch screens.
- **One rule set**, in one domain function used by every amount field (Game View stocks, resources, generator counts, mission progress, calculator fields, Trades costs, researcher levels, the rank box):
  - Under 1 M: whole numbers with separators (`1,234`). From 1 M: up to two decimals and the suffix (`1.23 M`).
  - Leaving a field, or Enter, always settles it to that format, and the saved value is the settled one. The exact-digits exception goes.
  - Fractions under 1 M round to whole numbers (owner to choose; alternative: they turn red).
  - Junk and negatives turn red, except mission progress, which stays allowed below zero.
  - Time-left fields are durations, not amounts, and keep their own format.
- **Mission text:** every threshold goes through the same format ("Spend Dark Science (1,200)"). The legacy comparisons list this as a deliberate change.

## 3. Game View
- **Stocks:** comrades per second moves to the bottom of the comrade box in muted text. All three boxes share one layout (title, field, footer row), so they're the same height with the fields lined up.
- **Generators:** a "Generators" heading above the note about progress bars.
- **Generator rows**, my reading of the request:
  - Row 1 is the generator picture and its progress bar, the same height as the active mission progress bar.
  - Row 2 is the count field, the name box and the card button, all the same height and lined up under row 1.
  - The Resources strip's icons and amount field use that same height.
- **Timer:** every bar shows its timer on the left at all times. A running bar counts down each cycle in step with the fill; bars under 0.5s show the cycle time.
- **Mission cards:** tall enough for the capsule, its ring and the calculator badge (44px).

## 4. Missions
- Rows are at least 44px with a mouse too, so the scripted ring and the badge fit inside.
- No line under "Upcoming": the first rank group drops its top border.

## 5. Researcher cards (Production and the calculator)
- **Portrait:** 4:5 (Game View's card popover too). Industry icon top left (`multi-industry.png` when it targets every industry); generator icon top right when it targets one generator. Tapping the portrait opens the details that the (i) opens today, and the (i) goes.
- **Level:** under the portrait, `x / y` as a progress bar. With no maximum, the bar shows the level with no fill.
- **Middle, top to bottom:** name; rarity, in the game's words; current effect with its icon; then "To next:" with the costs on the same line, or "Not owned yet", or "Max level".
- **Right edge:** a vertical stepper: plus, the level field, minus.

## 6. Leaderboard
- **Cards:** every big card's content is centred. The player card gets a larger avatar and name.
- **Trophies:** the trophy icon to the right of the number.
- **Player Rank:** `{rank} / {ranks in event}`.
- **Dates card:** headed "Timestamps".
- **Shortboard card:** "Rank 2 / 25" instead of "2 of 25" (owner to confirm the word).
- **Places:** ordinals with superscript suffixes, as on the old site, everywhere a place is shown.
- **Global table:**
  - Rows highlight on hover, as the Shortboard does.
  - The player's row uses the accent tint, which shows in both themes.
  - The move-up row gets the old site's stripes, in theme colours.
- **Shortboard table:**
  - Rows are exactly the avatar's height with no padding. A 40px avatar fits the two-line Place cell; at 32px, Place would have to fit on one line.
  - A Rank column between Trophies and Place.
  - "Global" becomes "Place": the top percentage, with the ordinal place small and muted below it.
  - "Researcher" rewards show as `5×` with the rarity's card icon.
- **Rank distribution:**
  - Axis titles: x "Rank", y "Player Count".
  - Hovering anywhere in a column shows its count.
  - The chart uses the body font.

## 7. Rank distribution placement (evaluation, nothing built)
- **Now:** at 1024px and up, Global and Shortboard share a two-column row and the chart sits below both. The Shortboard is 25 rows (about 1,100px at 40px rows), so the chart starts after it while the column under the shorter Global table stays empty.
- **Proposal:**
  - At 1024px and up, the chart moves into the left column under the Global table, kept vertical. Half width is about 600px at 1280px, which gives 31 ranks about 19px a bar, enough to read and hover.
  - The left column (Global, about 350–530px, plus the chart, about 380px) stays shorter than the Shortboard, so the page ends where the Shortboard ends.
  - Phones and tablets keep one column: Global, Shortboard, chart.
- **Horizontal bars:** not needed for this. They'd only pay off in a narrow column, would need about 450–500px of height for 31 ranks, and a distribution reads more naturally left to right.

## Owner's answers (9 November)
- Field font size: 14px everywhere, with `maximum-scale=1` added on iOS only.
- Decimals: round to the format on leaving a field.
- Shortboard card: "Place 2 / 25".
- Shortboard rows: 40px, with a 40px avatar.
- Rank distribution: in the left column under the Global table, vertical.
- Generator rows: as described in section 3.
- Trades: the trade researchers on the Trades tab get the new card. They already use the same `ResearcherGrid`, so section 5 covers them.

## Order and verification
Four commits: shell and inputs; Game View and Missions; researcher cards; leaderboard. Update the browser tests that pin the old layouts (density, game view, researchers, leaderboard). Check each change in the browser at phone and desktop widths, in both themes. Run unit tests, typecheck, build and the full browser suite.

# Event colours: page palette option and game rarity colours (8 November)

## Context

The owner wants an option where the page's background and accent follow the event's palette. They noted the palettes include very bright colours, card rarity colours follow rarity types rather than the accent, and the adcom-assets pipeline would have to expose the values.

Research (read only):
- Every balance bundle holds colour sets as MonoBehaviours, read with UnityPy `read_typetree()`. Each set has `MainColor`, `HighlightColor` and `ShadowColor`.
  - `Container [Root]` (and `[Tertiary]`): the panel colour.
  - `Container [Secondary]`: the accent.
  - `Container [Primary]`: the game's standard button colour (AdCom #59D734, Ages #6BCD18).
  - `Container [Rarity LteCommon]` and `[Rarity LteRare]`, plus `Rarity [..]` for text. The evergreen bundle has `Common`, `Rare`, `Epic`, `Supreme`.
  - `Banner` has a `Tint`.
- **No event accent:** where `Secondary` equals `Primary`, the event has no accent of its own. That covers every Ages event, AdCom's evergreen, and the four rank-up events (attack, defense, export, power), which share one generic theme.
- **Fusion:** the AdCom fusion events take `Container [Root]` from the shared `fusion` bundle, a dependency; the pipeline already records dependencies. The four Ages fusion events share one Root too.
- **Brightness:** 14 of the 48 panel colours give under 3:1 contrast with white, the worst being the fusion cream #FFE4A6 at 1.2. Winter's accent #FFFAE6 is near white.
- **Card colours:** the rare card colour equals the accent in 24 of 30 AdCom events; the common card colour equals the panel in only 7. In Ages they're independent picks.
- Extracted reference data: the scratchpad `palette/palettes.json` from this session.

## 1. adcom-assets: export `palette.json` per balance

Files: `app/steps/parse_uab.py` (inside `extract_uab_all`, which already walks each bundle's MonoBehaviours with its dependency bundles loaded) and `app/steps/finalize.py`.
- **Read:** collect the colour MonoBehaviours above by `m_Name`. Any set a bundle lacks is read from its dependency bundles, which covers fusion `Root`.
- **Write:** `dl_uab/<bundle>/palette.json`. `finalize` copies it to `data/<title>/<assetBalanceId>/palette.json` beside `balance.json`, using the existing balance-name mapping (Ages fusion names, `halloween` → `monster`).
- **Shape (version 1):** the game's own sets, uninterpreted. The tracker decides how to use them.
  ```json
  { "version": 1,
    "root": {"main": "#1C3C70", "highlight": "#2B5EB2", "shadow": "#0B172B", "from": "crusade"},
    "secondary": {...}, "tertiary": {...}, "primary": {...},
    "rarity": {"LteCommon": {"main": ..., "highlight": ..., "shadow": ..., "text": ...}, "LteRare": {...}},
    "bannerTint": "#C8000D" }
  ```
  For evergreen, `rarity` holds `Common`, `Rare`, `Epic` and `Supreme`.
- **Regeneration:** a small entry point that rebuilds palettes from the bundles already in `work/`, so testing needs no PlayFab login.
- **Check:** compare against this session's extract; Crusade must match the JSON export: #1C3C70 / #E00E1C / #C8000D.
- **Deploy:** the owner deploys adcom-assets. The tracker works without palettes until then.

## 2. Tracker server: include palettes in `/api/data`

File: `app.js`.
- Beside each `balance.json`, fetch `<assetBalanceId>/palette.json` and return `Palette: { [balanceId]: palette }`.
- A missing or invalid palette is skipped, never an error, because older asset data has none.
- Server test with a stubbed asset server: with palettes, without, and with a bad file.

## 3. Tracker: derive page colours from a palette (pure, tested)

New `client/src/domain/eventColours.ts`. No React.
- `pageColours(palette, theme)` returns values for `--canvas`, `--surface`, `--raised`, `--line`, `--accent` and `--accent-soft`, or null to keep the tracker's own.
- **Background:** mix the panel colour (`root.main`) into the tracker's neutral base in OKLab at fixed small ratios. Starting points: dark canvas 18%, surface 22%, raised 28%, line 35%; light canvas 10%, surface 4%, raised 16%, line 24%. Text colours stay the tracker's own.
- **Accent:** `secondary.main`, unless it equals `primary.main`, in which case the tracker's accent stays. If it misses 3:1 against the surface, shift its lightness in OKLCH until it passes. `--accent-soft` is the accent mixed into the surface.
- **Tests:** run all 48 real palettes through both themes:
  - Body text against canvas and surface at least 7:1, and muted text at least 4.5:1.
  - Accent against surface at least 3:1, and text on accent buttons at least 4.5:1.
  - The no-accent cases fall back.

## 4. Tracker: the In-Game theme (owner, 8 November)

Files: `state/store.ts`, `features/settings/SettingsSheet.tsx`, `App.tsx` and `styles.css`.
- **Setting:** a fourth Theme choice: System, Light, Dark, In-Game. It's saved in the existing `StyleConfig` key as `ingame`, so older saves stay valid.
- **Light or dark base:** chosen from the palette's panel colour, so the page reads like the game: a dark panel (OKLCH lightness under 0.6) gets the dark base, a light one (such as the fusion cream) the light base. With no palette, In-Game behaves like System.
- **Applying it:** `App.tsx` sets `data-theme` to that base and writes the derived values as inline custom properties on `<html>`, so every existing token follows. They're removed when another theme is chosen or the balance has no palette, and derived again when the balance changes.
- **Scope:** the balance on screen. Motherland uses the evergreen palette (owner: yes), and events and previews use their own.
- Events with no accent of their own keep the tracker's accent (owner).
- `RankChart` already redraws on `data-theme` changes. It also redraws when the derived colours change.

## 5. Tracker: researcher card backgrounds from the game

File: `features/calculator/ResearcherCard.tsx`, plus Production's cards.
- When the balance has a palette, use its rarity `main` colour for the portrait background, by the researcher's `Rarity`.
- With no palette, keep today's colours. Borders stay as they are.
- This doesn't depend on the theme: the cards always show what the game shows (owner).

## Owner's answers (8 November)

1. Not a separate switch: In-Game is a fourth theme option.
2. Card rarity backgrounds always use the game's colours.
3. Events with no accent of their own keep the tracker's accent.
4. Motherland is included.

## Order and verification

1. adcom-assets change and local regeneration, then a check against the extract.
2. `app.js` palettes and their test, then a rebuild of the local container.
3. `eventColours.ts` and its tests.
4. The setting and page wiring.
5. Card backgrounds.

Then browser tests:
- In-Game is the fourth theme choice. With it, Crusade gets the dark base, its tint and its red accent, the fusion cream gets the light base, and an Ages event keeps the tracker's accent.
- With no palette the page is unchanged, and the card backgrounds use the game colours.

Screenshots of Crusade, a fusion event (the cream), Winter and an Ages event, in light and dark, at phone and desktop widths.

# Leaderboard tab rework (7 November)

## Context

The owner tested the Leaderboard tab against live data. Five problems:
- The global position marker is misplaced, and the global table scrolls inside itself.
- Shortboard rows don't highlight on hover.
- Shortboard player avatars are missing.
- The old site's "Current Event Statistics" rank distribution is missing.
- The page should follow a new card layout.

Research in adcom-leaderboard (read only) found the causes:
- **Marker:** in November 2025 (`e7806c6`), the marker sat in its own column beside the table, with 80px rows and a 41px header offset. The August 2026 commit `b8d7bed` switched to Bootstrap's `table-sm` without updating that math.
- **Scrollbar:** the tracker's marker sits inside a horizontal-scroll wrapper, which turns into a vertical scrollbar when the marker reaches past the bottom.
- **Avatars and player rank:** the tracker's server drops `avatarId` and `lteRank`, which the upstream results carry in `resolvedPlayers.objectArray[].customData`.
- **Statistics:** the old `/api/event/:event/:id/finished` route counts `lteRank` across the full board into a rank distribution, and sums trophies. Its chart is a Chart.js bar chart.

## Server (Sonnet agent A)

Files: `server/leaderboard/parse.js`, `routes.js`, and `tests/server/leaderboard.test.ts` with its fixtures.
- **Avatar and rank:** add `player.avatarId` and `player.lteRank`, plus `avatarId` and `lteRank` on each Shortboard entry, read from `resolvedPlayers` `customData`. Each is `null` when absent.
- **Board summary:** while parsing the cached full board, also keep each player's `lteRank` count and the trophy total.
- **New endpoint `GET /api/leaderboard/:guid/stats`:** returns `{ players, rankDistribution: number[] (index = rank − 1, up to the highest rank seen), rankAverage, trophySum, cachedAt }`, built from the same 5-minute full-board cache, so it adds no extra upstream calls.
  - It needs any valid PlayFab ID as the anchor, as the old route did. It takes `?player=<id>` and falls back to the cached anchor.
  - Statuses are 503, 502, 404 and 400, as on the player route.
- **Tests:** fixtures carrying `customData`. The new fields and the stats numbers are checked against hand-worked values.

## Page (Opus, after the server contract is fixed in the brief)

Files: `client/src/features/leaderboard/LeaderboardPage.tsx`, `client/src/domain/leaderboard.ts`, `client/src/domain/leaderboardView.ts`, and a new `client/src/features/leaderboard/RankChart.tsx`.

**Order on the page**
1. The PlayFab ID box.
2. A card grid, stacked on phones:
   - Left, spanning three rows: the player's avatar and title.
   - Right, top row: Global Position and Shortboard.
   - Right, second row: Trophies and Player Rank. Player Rank shows while the event is live, as on the old page.
   - Right, third row: one card spanning both columns with Joined and Last updated.
3. Global Leaderboard and Shortboard, side by side on wide screens and stacked on phones.
4. Rank Distribution: a heading, "Cumulative trophies: {sum}" in game format, and the bar chart.

**Global table**
- No inner scroll, with every row shown.
- The marker moves to its own column beside the table, outside any scroll area, as in the 2025 page. Its position is measured from the real row positions in the browser, not fixed pixel constants. That way the move-up line, compact rows and font changes can't push it off again.
- The fraction-through-the-bracket rule stays the same.

**Shortboard**
- Rows highlight in the accent colour on hover.
- Each row shows the player's avatar. The avatar id maps to its picture through the `common` balance's `Avatars` list, which the tracker already loads: `VisualKey`, then the asset server's `avatars/<key>.png`. A missing avatar leaves an empty slot.

**Rank chart**
- Chart.js, as on the old page, added as an exact pinned version at least two weeks old.
- Bars per rank from 1 to the event's highest rank. The event balance's `Ranks` length pads the server's list.
- Colours come from the theme tokens, light and dark. Tooltips read "Rank n: x players".
- Thin bars with rounded tops and soft gridlines.

**Numbers:** in game format throughout. Dates stay locale dates.

## Tests

- **Server:** the unit tests above.
- **Browser** (`tests/e2e/leaderboard.spec.ts`, with `page.route` mocks extended for avatars, rank and stats):
  - The card grid's order and its stacking on phones.
  - The two tables side by side on desktop.
  - No vertical scroll inside the global table.
  - The marker's centre lies within its bracket row, using the measured layout, and doesn't overlap the next row.
  - Shortboard hover changes the row background, and avatars render.
  - The chart canvas renders, and "Cumulative trophies" shows the mocked sum in game format.

## Verification

- `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`.
- With `npm run api:local` running, check the live event with a real PlayFab ID against the old leaderboard page: position, marker bracket, Shortboard avatars, and the rank distribution totals.
- Commit on `new-tracker`; push only when asked.

---

# Beta feedback, round 3 (7 November)

## Context

The owner tested further and listed fixes: calculator field layout, Enter to calculate, researcher picture proportions, Game View sizing and timer behaviour, rejecting non-numbers and non-whole counts, and a new Up/Down stepping rule. Earlier rules still apply: no modals, phones keep 44px targets, Tab moves straight between fields, game number format everywhere, and negatives allowed only in typed mission progress.

## 1. Up/Down stepping (Opus)

Files: `client/src/domain/inputSteps.ts` and its test, `client/src/features/calculator/useFieldKeyboard.ts`, `client/src/features/game/AmountInput.tsx`.

New rule for every amount field (generator counts, resources, comrades, mission progress):
- Below 100, a step is 1.
- From 100 up, a step is 10^(floor(log10 x) − 1).
- **Down from an exact power of ten** uses the smaller step: 1,000 goes to 990, and 100 goes to 99.
- **Values off the grid snap to it:** 1,234 goes up to 1,300 and down to 1,200, so you land on the owner's sequence: 0, 1, … 99, 100, 110, … 990, 1,000, 1,100 … 990 T, 1 AA, 1.1 AA.
- Results show in game format.
- Rounding is done on the step grid, with a small tolerance, so floating point can't leave 1,099.9999.
- Down never goes below 0 (or below 0 in progress fields too; negatives stay typing-only).
- Researcher levels keep their ±1 steps, and trade costs keep their ±1-trade steps.

The old legacy step kinds (comrades and comrades-per-second sizes) are replaced. Their part of `tests/legacy/inputSteps.test.ts` goes, since the behaviour deliberately differs now. New unit tests use the owner's sequence as expected values.

## 2. Validation (Opus)

Files: `client/src/domain/inputSteps.ts`, `client/src/features/calculator/fields.ts`, and callers.
- "Infinity", "NaN" and anything else that doesn't come out as a finite number are invalid (red), never saved, and never reformatted.
- **Whole numbers where the game requires them:** generator counts and trade counts must be whole. Below 2^53 a fraction like 2.5 is invalid; above it every stored number is already whole. Researcher levels already accept digits only.
- Resources, comrades and mission progress may have decimals.

## 3. Calculator and researcher pictures (Sonnet agent)

Files: `GeneratorsPanel.tsx`, `MissionCalculator.tsx`, `NumberField.tsx`, `ResearcherCard.tsx`, `PropagandaCard.tsx`, and the calculator tests.
- **Fields:** one column, in three groups under headings: Generators (tier order), Resources (resource and mission progress), and Comrades (comrades and the read-only comrades per second).
- **Enter calculates:** the calculator's fields sit in a real `<form>`, and its submit runs Calculate. Enter in any field calculates, and the Calculate button is the submit button.
- **Pictures:** the image fits its 3:4 box without spilling over. The picture is drawn at the box's size with `object-cover` and the overflow clipped. The box keeps its size.

## 4. Game View (Sonnet agent)

Files: `client/src/features/game/*`, `client/src/domain/generatorInfo.ts` (the ms/μs formatter), and the Game View tests.
- **Bigger stock titles:** the titles above the comrades, science and gold boxes get larger.
- **Generator count box:** sits below the generator picture, wide enough for "999.99 AAAAA" in Geist Mono without clipping.
- **Cycle times:** the generator bar's time uses the ms/μs formatter (`formatCycleTime` in `generatorInfo.ts`) instead of raw decimals.
- **Manual cycle:** tapping a generator that isn't automated runs one cycle. The bar fills while the time counts down, then the bar returns to empty and the timer shows the full cycle time again. In memory only, as before.

## Order

- I do 1 and 2 first, since both agents' fields use them.
- Then two Sonnet agents take 3 and 4 in parallel, on separate files.
- Agents don't commit. I review, run everything, and commit.

## Tests

- **Unit:** stepping follows the owner's sequence, including down from powers of ten, snapping, never below 0, and the 1 AA boundary. Infinity, NaN and non-whole counts are invalid.
- **Browser:**
  - Enter calculates.
  - The calculator's three headed groups are in one column.
  - Pictures don't overflow their box.
  - The Game View count box shows "999.99 AAAAA" in full.
  - The manual cycle's timer counts down and resets.
  - Infinity typed in a field turns it red.

## Verification

- `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`.
- Check the calculator and Game View in the preview on desktop and phone.
- Commit on `new-tracker`; push only when asked.

---

# Beta feedback, round 2 (7 November)

## Context

The owner reviewed the density pass (committed locally, not pushed) and sent a second list. It covers the page banner, Game View layout, the Missions tab, researcher cards, generator info, the Schedule page, number formatting everywhere, and a leaderboard status line in Settings. Rules from before still apply: no modals (anchored popovers are fine), phones keep 44px tap targets, and Tab moves straight between number fields.

## Owner decisions

- **Banner title:** a self-hosted tall condensed font (Oswald, pinned exact version through `@fontsource`), used only for the banner title.
- **Calendar:** a "Today" button, event icons inside the day cells, the chosen event's date range highlighted, and a bigger calendar that uses the width beside the list.
- **Game View generators:** always one column. The two-column layout is removed.

## A. Page banner on every view (Opus)

Files: `client/src/features/shell/AppShell.tsx`, a new `client/src/features/shell/PageBanner.tsx`, `client/src/features/game/GameViewPage.tsx` (remove `GameHeader`), `package.json`.

- The event's banner (Motherland's in evergreen) fills the top of the page background, full width and flush under the navbar. It keeps its proportions, capped at a sensible height, and fades into the page colour. It shows on every view, not only Game View.
- The page content starts on top of the banner. Its first line, at the banner's lower edge, is the balance name in Oswald, large and upper case, with the description below and the dates on the right.
- The existing banner URL rule (`iconUrl('banner.png')` with `/icon/` removed) moves into `PageBanner`. No banner image means no fade, only the title.

## B. Game View (Sonnet agent)

Files: `client/src/features/game/*`.

- **Stocks:** a small centred title above each box: "Comrades • 12/sec" (Population in Ages), "Science" or "Dark Science", and "Gold". The per-second line inside the comrades box goes, since the title shows it.
- **Missions:** more space above, under an "Active Missions" heading.
- **Resources:** the active resource and its amount box always sit together as one group, then a clear gap, then the other resources.
- **Generators:** one column at every width. The two-column layout and its test are removed, and the page height limit is reset to fit one column.

## C. Shared inputs and number formatting (Opus)

Files: `client/src/domain/format.ts`, `client/src/domain/inputSteps.ts`, a new `client/src/ui/inputStyles.ts`, and every input.

- **One input style:** a shared class string (`inputClass`) for height, background, border, padding, focus and invalid state. `AmountInput`, `NumberField`, the researcher level input, the trade cost input, the rank input and the PlayFab field all use it, so they look the same.
- **Game formatting everywhere:** every number that is a game value goes through the game's formatter (`bigNum`, `shortBigNum` in `client/src/domain/format.ts`). That covers trophies, places, counts and costs. The `toLocaleString()` calls in the Leaderboard page are replaced. Dates stay as dates.
- **Self-formatting inputs:** amount fields accept plain numbers, scientific notation (`1.6e+18`), full digits, or game notation. When the field loses focus, a valid value is rewritten in game format (`1.6e+18` becomes `1.6 BB`). While typing, nothing is rewritten.
- **KKK becomes KFC:** the parser understands `KKK` as the power the game calls `KFC`, and the formatter always prints `KFC`.
- **Tests:** unit tests for scientific notation, full digits, KKK to KFC, and reformatting on blur. A browser test that typing `1.6e+18` then pressing Tab shows `1.6 BB`.

## D. Researcher cards and generator info (Sonnet agent)

Files: `ResearcherCard.tsx`, `ResearcherGrid.tsx`, `PropagandaCard.tsx`, `GeneratorDetailsView.tsx`, `GeneratorInfo.tsx`, `client/src/features/missions/MissionRow.tsx`, `MissionSections.tsx`.

**Researcher cards**
- The portrait is twice its current height, with its width set by the in-game card art's proportions (about 3:4, width:height from the owner's screenshot). Square researcher images are cropped to fit (`object-cover`).
- Less padding overall. More space between the name and the level line.
- The level selector moves to the bottom of the card.
- The next-level cost gets a small "To next:" label right above it.
- **Borders:** rarity decides the colour, and every border is solid. They used to be dashed for event rarities, which was the dotted look the owner saw. The colours follow the game: common grey, rare orange, epic purple, supreme red. The rule is noted in a code comment.

**Generator info panel (Game View and Production)**
- The automator researcher's picture is twice its current size.
- Instead of the multiplier list, it shows the same "Level x / max" and effect icon and value as the researcher cards.
- More space above each section heading.

**Missions tab**
- Mission cards get the same compaction as the rest: `h-control` rows, less padding, a smaller icon, and a tighter grid gap.
- Target: at least 30% shorter than today at 1280×800, measured before and after.

## E. Schedule (Opus)

Files: `client/src/features/schedule/*`.

- **Today button:** a "Today" button jumps the calendar to the current month and selects today.
- **Bigger calendar:** it fills the space beside the list, with larger day cells.
- **Event icons:** each day shows the icon of the event running then.
- **Highlighting:** choosing a list entry highlights its whole date range.
- **Source dots:** each list entry gets two dots on the right, labelled for screen readers: "Schedule file" and "Leaderboard API".
  - Green means found in that source, red means not found.
  - The leaderboard dot is grey (unknown) when the API couldn't be reached or hasn't loaded yet.
- **No more trailing 1 in links:** the `at=` value ended in 1 because I added a millisecond, to keep the time inside the event. Links now use the exact start time, which already falls inside the event.

## F. Settings: leaderboard status (Opus)

Files: `client/src/features/settings/SettingsSheet.tsx`, store.

- A line in Settings under About: "Leaderboard: connected (434 events)", "Leaderboard: not available", or "Leaderboard: checking…".
- It uses the existing `leaderboardEvents` state and the `unavailable` flag from `/api/leaderboard/events`, now kept in the store.

## Order

- I do A, C, E and F.
- Two Sonnet agents take B and D in parallel, on separate files. C's shared `inputClass` and formatter changes land first, so the agents use them.
- Agents don't commit. I review, run everything, and commit each part.

## Tests

- Update the density, game, calculator, production, schedule and settings tests.
- **New checks:**
  - The banner spans the full width on Game View, Missions and Production.
  - Game View generators are one column.
  - Inputs reformat on blur, including KKK to KFC.
  - Source dots carry the right labels.
  - Today moves the calendar.
  - The Settings status line appears.
- Height limits are adjusted only where the owner's requests add height, which affects Game View's one column, the researcher portraits and the banner.

## Verification

- `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`.
- In the preview, at 1280×800 and phone emulation, light and dark, AdCom and Ages, Motherland and an event. Report before and after heights for the Missions tab.
- Update `NEW_TRACKER_PROGRESS.md`. Push only when the owner says so.

---

# Density pass (7 November)

## Context

The beta's first feedback is that everything is too big: lots of scrolling, especially on the Researchers tab, and a top bar that eats space and pushes content down. Kat asked for "tab support", which the owner confirmed means Tab moving straight from one field to the next.

The goal is the old tracker's density without its modals.

Measured on the live beta at 1280×800:

| Area | Now | Target |
|---|---|---|
| Calculator Researchers tab | 1,917px (21 cards at 471px, 6 across) | ≤ 700px |
| Calculator Generators tab | 1,274px (13 stacked fields) | ≤ 400px |
| Calculator start on the mission page | 406px down | ≤ 250px |
| Game View page | 2,197px (generator rows 114px each, 768px column) | ≤ 1,300px |
| Pinned top bar and tabs | 101px | 56px on wide screens |

## Owner decisions

- Small anchored popovers are fine. They have no dimmed background, sit next to their button, and close when you click elsewhere. Modal dialogs stay limited to the two existing confirmations.
- Phones keep 44px tap targets but lose the extra padding, and researchers become compact rows. Desktop shrinks controls when a mouse or trackpad is in use.
- Easy Tab movement is very important. Tab goes field to field, skipping − / +, info and popover buttons.

## Step 1: shared foundation (Opus)

Files: `client/src/styles.css`, new `client/src/ui/HelpTip.tsx`, new `client/src/ui/InfoPopover.tsx`, and the shell.

- **Control height token:** `--control` is 2.75rem by default and 2rem under `(pointer: fine)`. It's exposed through `@theme` as `--spacing-control`, so `h-control`, `min-h-control` and `size-control` work. Feature code switches from `h-11` / `min-h-11` / `size-11` to these, mechanically.
- **`HelpTip`:** a small "?" button next to a heading that opens a Radix Popover holding the existing explanation text. The calculator intro, notation hint, option descriptions and Production intro move into these.
- **`InfoPopover`:** an "i" button with a Radix Popover, reused for researcher details and anything similar.
- **Top bar:** at `lg` and up, the tabs move into the header row, giving a single 56px pinned bar. The rank controls become a Popover anchored to the rank bar instead of an inline panel.
- **Tab order:** a convention that − / + and popover triggers get `tabIndex={-1}`. They stay clickable, and plain Up and Down still step a focused field, so keyboard users lose nothing.

## Step 2: calculator, researchers, Production (Sonnet agent C)

Files: `ResearcherCard.tsx`, `ResearcherGrid.tsx`, `PropagandaCard.tsx`, `GeneratorsPanel.tsx`, `NumberField.tsx`, `MissionCalculator.tsx`, `CalculatorOptions.tsx`, `TradesPanel.tsx`, `TimeLeftFields.tsx`, `client/src/features/production/*`, `client/src/features/mission/MissionPage.tsx`.

**Researcher cards become one compact row:**
- Left: the portrait at 56px (48px on desktop) with its target icon.
- Right:
  - Name, then "Level x / max" with the effect value.
  - A compact stepper.
  - The next-level cost on one line.
- The unlock rank, first guaranteed and quote move into the card's `InfoPopover`.
- Columns: 1 on phones, 2 from `sm`, 3 from `lg`, 4 from `xl`. The 6-wide grid goes.
- Propaganda gets the same compact shape.

**Number fields:**
- One line each: icon, then the input with the label as visible placeholder text and as the accessible name.
- The error shows below only when invalid.
- Generator fields flow top to bottom in CSS columns (2 from `sm`, 3 from `lg`), keeping tier order.

**Mission page:**
- The reward sits beside the mission header on wide screens, and the explanation paragraphs move into `HelpTip`s, so the calculator starts higher.

**Production:**
- The same compact researcher rows and fields.
- The generator columns get tighter padding.
- Trades become rows.

## Step 3: Game View (Sonnet agent B)

Files: `client/src/features/game/*`, `client/src/features/calculator/GeneratorInfo.tsx` and `GeneratorDetailsView.tsx` (spacing only).

**Width and layout**
- Widen to `max-w-5xl` on desktop.
- From `lg`, generators sit in two columns, keeping tier order top to bottom then left to right.

**Generator rows**
- About 72px on desktop: a 40px icon, the count input beside it rather than under it, and tighter bar and label rows.
- Phones keep 44px targets but lose spare padding.

**Other sections**
- **Stocks:** icon and input on one line, with comrades per second as a small line inside the box. About 64px instead of 114px.
- **Boost row:** about 72px instead of 120px, with a smaller flush picture and the label underneath.
- **Banner header:** shorter on desktop, about 112px instead of 144px, with text kept readable.
- **Card popover and info panel:** tighter padding.
- **Tab order:** inputs only (counts, stocks, resource amount, mission progress). The card, info and icon buttons skip.

## Order

- Step 1 first, by me, since everything uses the token and popovers.
- Then agents B and C run in parallel on separate files, without committing. I review, run everything, and commit each step.

## Tests

- **Height budgets:** Playwright checks at 1280×800, each a regression test for the target table: the calculator Researchers tab ≤ 700px, Generators tab ≤ 400px, calculator top ≤ 250px, Game View ≤ 1,300px, and the pinned bar ≤ 60px on desktop.
- **Tab order:** from one researcher level field, Tab lands on the next researcher's level field. The same holds through calculator generator fields and Game View count inputs.
- **Popovers:**
  - Rank, help and researcher popovers open, close on Escape and outside click, and don't move the content below them.
  - There's still no modal dialog except the two confirmations.
- **Phones:** tap targets stay at least 44px (a check on control heights at Pixel 7 size), and there's no sideways scroll at 320px.
- Existing tests move to the new labels where they changed. Accessible names for fields stay the same, so most won't change.

## Verification

- `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build`.
- In the preview, AdCom and Ages, Motherland and an event, light and dark, at 320px, 390px and 1280×800, comparing against the measured "Now" numbers.
- Update `NEW_TRACKER_PROGRESS.md`, then the owner redeploys the beta.

## Roadmap note (not part of this pass)

Graphs aren't in the Future Plan, the progress file or the survey. The owner's idea, charts of production and comrade requirements by rank, gets added to the roadmap as a new item to plan separately.

---

# Leaderboard, Schedule and polish brief (4 November)

## Context

The owner wants the player-facing leaderboard page moved into the tracker, for AdCom only. They also want a calendar and an All Events picker in the mode menu, and a long list of Game View, Production, Trades and calculator refinements.

The leaderboard data comes from Hyper Hippo's leaderboard API, which needs a secret token, so the tracker gains a small server-side part.

Everything stays on `new-tracker`, with a plan first and one commit per stage. Large code goes to Sonnet subagents, as the owner asked, with one writer per set of files. Other repos are only read.

## Owner decisions (4 November)

- Leaderboard data comes from the tracker's own server, cached, with the archiver's rate limits.
- The PlayFab ID box is copied once from the old site's `playerId` into `adcom-mission-tracker:playerId`, then kept separately.
- Schedule uses a plain calendar icon until the owner adds game art. AdCom has no calendar icon.
- The Leaderboard tab needs an event with a leaderboard entry that has already started. Events can come from either source. Bracket rewards appear only when the schedule file has the entry.
- Event accent colours don't exist in the game data. Researcher card backgrounds go on the waitlist.

**Owner action needed:** add `API_URL_LEADERBOARD` and `API_GCLOUD_TOKEN` to the tracker's `.env`, using the same values as adcom-leaderboard. I won't copy secrets between repos. Without them the tab shows "Leaderboard unavailable", and only fixture tests can run.

## Stage 1: server leaderboard API (Sonnet agent A)

Files: new `server/leaderboard/*.js`, plus route wiring in `app.js`.

**Upstream client:** a port of the rate-limited client from `adcom-leaderboard/adcom-api.js` and the archiver's URL builders (`leaderboard-archiver/src/adcom_archive/api.py`):
- Header `_token`, concurrency 4, 8 requests per second.
- Retry on 429/5xx, honouring `Retry-After`, with a 10 second timeout.

**Endpoints**, all JSON:
- `GET /api/leaderboard/events`: the parsed Kestrel `/leaderboards` list, cached for 10 minutes. Each row has `guid`, `theme` (`definition.name`), `start`, `end`, `status`, `players` and `divisionSize`.
- `GET /api/leaderboard/:guid/player/:id`: registration plus results for one player, giving player position, count, trophies, segment, joined and updated dates, and the division top list with ordinals.
  - Global bracket cut-offs come from one full-board call per event, made with the archiver's anchor approach and cached for 5 minutes. They're computed as in `adcom-leaderboard/app.js` `rankedEntryData`.
  - Before building it, I'll test whether the per-player call can skip the full board (a small `topCount`). If it can't, the full board is still fetched at most once per event per 5 minutes.
- A missing token returns 503 with a clear message.

**Tests:** Vitest node tests using the archiver's captured fixtures as their own copies, plus a mocked `fetch`. Each test holds its own expected values.

## Stage 2: schedule reconciliation, mode menu, calendar (Opus)

**Reconciled list:** `client/src/domain/eventList.ts` merges `schedule.json` one-offs and cycles (existing `getSoonestLteInfos` logic in `client/src/domain/schedule.ts`) with the API events.
- A schedule entry and an API event match on theme, with starts within 24 hours.
- Each row keeps its schedule entry (for balance, milestones and rewards) and its API guid, either of which may be missing.
- `at=<millis>` resolves against this list. API-only events use the newest balance of that theme from the manifest, or the existing "new content" notice.

**Mode menu:** Motherland, Live event, then Schedule and All Events, one selected at a time.
- **Schedule** opens a picker page (`view=schedule`): react-day-picker (pinned) marks event days, with a scrollable list beside it, or below it on phones. Each list row shows the icon and name large, and the date range muted. Choosing one navigates with `at=`.
- **All Events** (`view=events`) lists every balance id alphabetically by display name, showing its balance id. Choosing one opens `balance=`.
- These pages aren't tabs. The Events tab is removed, and Reference stays.

## Stage 3: Leaderboard tab (Opus, after stages 1 and 2)

- Shown only for AdCom. On Ages, `view=leaderboard` falls back to Game View. It's available only when the event has an API guid and has started; otherwise it says why.
- **PlayFab ID:** uppercase, at most 16 characters, saved across events, and copied once from `playerId`.
- **Results:** global position and Top x%; trophies in large type; Shortboard type, parsed from the segment as `getSpendingCategory` does; and join and last-updated dates below.
- **Global and Shortboard tables:** the old page's format and position marker, plus a Reward column.
  - Rewards come from `LteLeaderboards` and `LteShortLeaderboards`, via the entry's `LeaderboardId` and `LteShortLeaderboardId`.
  - Rewards are drawn with the existing reward icons (`client/src/features/mission/MissionPage.tsx` `partIconUrl`).
  - Shortboard player names use the old site's ordinal word list, ported with its own test.
- Archived events show position and count only, as the old page did.

## Stage 4: Game View (Sonnet agent B)

Files: `client/src/features/game/*`.

**Header and stocks**
- **Header:** the event or Motherland banner full width, fading at the bottom.
  - Left: the full name in large upper case (`lte.<theme>.name`, "Motherland" for evergreen), with the description below (`lte.<theme>.desc`; Motherland has none).
  - Right: the date range, when there is one.
- **Stocks row:** comrades, with comrades per second always shown beneath them, then science, then gold, all as shaded inputs.
  - Tapping the comrade icon opens Production on Trades.
  - Gold is saved but used nowhere, as asked.

**Missions**
- Cards are centred for 1 to 3 missions, and the uneven left border goes.
- The progress bar has a text cursor. Every clickable element gets a pointer cursor, set app-wide in `styles.css`.

**Resources and boost**
- One line height of space, then a "Resources" heading outside one container holding the industry icons (pointer) and the amount (a shaded input with a text cursor).
- **Boost button:** the picture is flush with the top and sides, with rounded top corners and a flat bottom. The label reads "Boost" when off and "x2" (the real power) when on.

**Generators**
- One line height of space, then two notes:
  - "Generator progress bars do not update values; only manual updating is supported." This shows only when a visible generator's researcher is level 1 or higher.
  - The base-output note with the crit icon, only when crit chance is above 0.
- **Rows**
  - Tapping the icon runs one cycle on a generator that isn't automated. This is in memory only, and resets when the level changes or the page changes.
  - The count is an always-visible shaded input.
  - The output gets an asterisk when crit chance is above 0.
  - Titles read "Name - Tier n".
- **Card button:** a Radix Popover (new pinned dependency) with the card picture, name, level, and the multiplier with its icon, plus − and + buttons.
- **Info panel**, shared with Production (`client/src/features/calculator/GeneratorDetailsView.tsx` is rewritten):
  - The description (`resource.<id>.longdesc`).
  - Costs and Outputs side by side, in aligned columns of header, icon and value. Outputs shows one cycle and science per bubble.
  - Generates: base per cycle, average per cycle with crits, base per second, average per second. Short times show as ms or μs, with 3 significant figures.
  - Modifiers: power, discount, speed, crit chance and crit power on one aligned line.
  - Automator: the researcher's picture and name, with its multipliers by level ("x2 / x4 / x8 …", the current one marked). No unlock or first-guaranteed lines.

## Stage 5: Production, Trades, calculator (Sonnet agent C)

Files: `client/src/features/production/*`, `ResearcherCard.tsx`, `PropagandaCard.tsx`, `ResearcherGrid.tsx`, `TradesPanel.tsx`, `MissionCalculator.tsx`, `GeneratorsPanel.tsx`.

**Generators**
- Each industry gets its own container, and a generator opens the same info panel as Game View.

**Researcher cards**
- "Level x / max", centred text, the unlock rank, and first guaranteed shown as the rank its mission is in.
- The quote (`researcher.<id>.flavor`) at the bottom. AdCom cards get wider for quotes; Ages has no quotes and keeps its widths.
- The grid aligns its items to the top, so card heights may differ but each row starts level.
- The per-card Max button becomes a cost readout for the next level: cards and science or dark science, from `ResearcherRankCosts`. Max all and Set all to 0 stay.

**Propaganda card**
- No black margins and no ads text.
- The power icon with x1 or x2, and a button reading "Boost" when off or "Active" when on.

**Trades**
- A trade field with zero trades shows the base cost as its value, such as 500.
- The label becomes "Comrades per second".

**Calculator**
- Generators are listed top to bottom.
- Comrades per second is display only.
- Import Counts is hidden.

## Order and parallel work

Agents A, B and C start together. Their files don't overlap, and none of them touches `store.ts`, `navigation.ts`, `App.tsx` or the shell, which I own. They don't commit; I review, run everything, and commit each stage.

I do Stage 2 while they work, then Stage 3 once Stage 1's contract is in. Stage 1's response shapes are fixed in the agent brief, so Stage 3 can build against fixtures.

## Tests

- New tests hold their own values, with no dependency on old commits.
- **Server:** fixture-based, with a mocked `fetch`.
- **Domain:** reconciliation matching, bracket and reward lookup, segment parsing, ordinal names, and the time formatting.
- **Browser:**
  - Calendar and All Events navigation.
  - The Leaderboard tab against a mocked API route (`page.route`), checking that Ages has no tab and an unstarted event has no tab.
  - Every Game View interaction above, and the Production, Trades and calculator changes.
  - No sideways scroll at 320px.

## Verification

- `npm run typecheck`, `npm test`, `npm run test:e2e` and `npm run build` after each stage.
- In the preview, AdCom and Ages, Motherland and an event, light and dark, at 320px, 390px and desktop.
- With the token added, check one real player ID against the old leaderboard page for the same event. Without it, only the mocked tests can run, and I'll say so.
- Update `NEW_TRACKER_PROGRESS.md` and memory, then report what to review.

---

# Game View and layout brief (31 October, done)

## Context

The owner reviewed Phase 3 and gave a layout brief on 31 October. The screenshots show how the game presents information. They are not a request to copy its visual style, so colours, fonts and panels stay as they are.

The brief adds a new default Game View tab, moves rank to the top bar, gives the app a new URL scheme, and reworks Production. Missions stays as it is, apart from rank moving out. All work stays on `new-tracker`, with one commit per step, nothing pushed.

The two mission fixes are already made but uncommitted: internal mission order, and no complete button on the mission page. They become the first commit, along with the progress file.

## Decisions from the owner

- Only the generator bars move on Game View. Numbers change only when typed.
- The green generator button is a label and does nothing when tapped.
- Own missions link to the entered amounts. Editing either side updates the other. All other mission types are typed by hand and saved per mission.
- Old tracker links are dropped, to minimise legacy code. They just open the default page.

## Step 1: rename modes (mechanical, no behaviour change)

- `TrackerMode` becomes `'evergreen' | 'lte'`. Names follow: `mainRank` to `evergreenRank`, `eventInfo` to `lteInfo`, `isEvent` to `isLte`, and so on.
- **Unchanged on purpose:** saved keys and values (`main-Completed`, `event-<ms>-Completed`, `CurrentMode`), so saves keep working, with translation in `client/src/state/store.ts`. Asset paths (`main/...`), the `main` theme id, and all player-facing words also stay.
- `tests/legacy/harness.ts` and the golden test translate at their boundary, because legacy code and stored traces still say `main` and `event`.

## Step 2: URL

- `title=adcom|ages` maps to `6bf5` and `dc4bb` through `TITLES`. `mode=evergreen|lte`.
- LTE selection: `at=<millis>` opens the schedule entry running at that time. `balance=<balanceId>` opens an LTE manually, with no schedule entry.
- `rank=<n>`, `view` and `mission` stay.
- The URL always shows `title` and `mode`: filled in with replaceState on load, and kept in step on every switch. Parameters win over saved values. Back and Forward can change the game.
- Rewrite `client/src/domain/urlParams.ts` as a small new parser, removing `event`, `eventOverride`, `timeOverride`, `mode=main`, `mode=event`, `mode=schedule` and `rank=event`. Delete `tests/legacy/urlParams.test.ts` and replace it with plain tests that hold their own expected values.

## Step 3: top bar

- Left: mode selector. Centre: `Rank x`, progress bar, `x/y`. Right: game switch and settings.
- Tapping the rank opens `<`, rank input and `>` beneath the bar.
- **Phones:** the mode selector shrinks to its icon so rank fits on the same row, down to 320px wide.
- **Motherland:** arrows change rank.
- **LTE:** ranks only move forward, as today. `<` is hidden, and `>` or the input marks earlier missions complete, with the existing warning.
- Replace `currentRankLabel` in `client/src/domain/missionView.ts` with a function returning rank, done and total. Remove the rank label and `RankControls` from the Current section. Update its "use the right arrow" message.

## Step 4: smaller changes

**Settings and footer**
- Move GitHub, Privacy, Terms and the build ID (7 characters) from `client/src/features/shell/Footer.tsx` to Settings. The GitHub link just says GitHub.
- The footer keeps only the Fan Content Policy statement.

**Keyboard**
- Only plain Up and Down remain. Remove Enter, Ctrl, Shift, Alt and jump keys from `client/src/features/calculator/useFieldKeyboard.ts` and `client/src/domain/inputSteps.ts`, plus the help lines in `MissionCalculator.tsx`.
- Trim the matching cases in `tests/legacy/inputSteps.test.ts` and `tests/e2e/calculator.spec.ts`.
- Remove Keyboard Shortcuts from the Phase 4 Reference scope.
- Esc closing a dialog and Enter submitting the rank field are normal browser behaviour, so they stay.

**Production**
- **Generators:** one column per industry, top to bottom, from the `md` width up. If the columns don't fit, they scroll inside their own area. Phones stack industries.
- **Researcher images:** 75% of the current width and height. Wider screens use more columns (`sm:4 md:5 lg:7 xl:8`). Phones keep two columns with the image centred at 75%.
- **Max buttons:** Max on each researcher, plus Max all and Set all to 0 at the top. Set all to 0 asks for confirmation. All 1,370 researchers in the data have a max level.
- **Levels:** Up and Down change the level by 1.
- **Custom values:** remove `CustomValue`, `setCustom` and `ResearcherOverrides` use. Saved custom levels of -1 load as 0.

**Propaganda**
- On by default everywhere, including calculators. Saves with no value count as on. An explicit off stays off.

## Step 5: Game View

New `client/src/features/game/`, a `game` view, and first of five tabs. It becomes the default, so `view=missions` opens Missions. Single centred column, about 768px wide, on large screens.

1. **Comrades and science:** two boxes, each an icon with an input. Comrades or population, plus Science, Dark Science or the title's equivalent. No Gold. Comrades reuses `client/src/features/calculator/fields.ts`. Science is a new value in the saved form.
2. **Current missions:** each card has the requirement container, the capsule button beside it, and the progress bar below both. Tapping the requirement completes the mission through the existing `clickMission`. The capsule opens the existing mission page. Tapping progress opens an input.
3. **Progress values:** saved under a new `MissionProgress` key per mode. The calculator's Mission Progress field uses the same value, falling back to the existing `resourceProgress`.
4. **Industry selector:** every industry can be selected, including locked ones. Tapping the active industry's amount edits it. The choice is saved per mode.
5. **Boost row:** a propaganda toggle, with a blank "RevRushes coming soon" box to its left.
6. **Generators for that industry:**
   - Round icon with the count below it. Tap to edit the count.
   - Bar with a CSS animation at `cycleSeconds` from `industryTiers` in `client/src/engine/model.ts`.
   - A generator with no automator level shows a still bar and its cycle time, as in the game.
   - A label-only button with the generator name.
   - A card button with an icon and researcher level. It opens Production at that researcher, scrolled into view and highlighted.
   - An info button that expands the existing `GeneratorDetailsView`.

**Layout note:** three mission cards fit across from about 640px. On phones the capsule beside the requirement leaves too little text width, so cards stack, one per row. I'll check this at real sizes.

**Beta placeholders until the owner decides:**
- Generator rows show base output per cycle. Very fast generators show per second.
- Unlock missions use a typed 0/1.

## Tests

- New Vitest tests: URL parsing, rank progress, mission progress linking, max all, propaganda default, and saved -1 levels.
- New Playwright tests at both widths: URL on load and Back, top bar rank, every Game View interaction, Production columns.
- Existing e2e tests that assume Missions is the default get `view=missions`. The golden traces must stay untouched.
- New tests hold their own expected values, in line with the no-old-code rule.

## Verification

- After each step: `npm run typecheck`, `npm test`, `npm run test:e2e`, and `npm run build` at the end.
- In the running preview, in AdCom and Ages, Motherland and an LTE, light and dark, at 320px, 390px and desktop: walk through Game View, the rank control, Production and Settings.
- Load a save from before this work and confirm completions, rank and researcher levels survive.
- Update `NEW_TRACKER_PROGRESS.md` and tell the owner what to review. Phase 4 waits for their go-ahead.

---

# Mission Tracker revamp: React/Vite plan (original, for Phases 4 to 6)

> **Current status and later decisions:** see `NEW_TRACKER_PROGRESS.md` in the repo on branch `new-tracker`. It overrides this plan where they differ.

## Context

The tracker is a 2019-era page: one 5,855-line script, 13 modals, Bootstrap 4, jQuery and no tests. About 70% of players are on mobile. This plan rebuilds the front end so it feels like 2026 without confusing existing players, and creates a base for the Future Plan PDF features.

The leaderboard, the archiver, the asset server and any merge to `master` are outside this plan.

## Ground rules

- All work is on `new-tracker`, cut from `master`. `deploy.yml` only deploys `master`, so nothing goes live. Commits land at the end of each phase. Nothing is pushed unless you ask.
- **Strictly preserved:** mission order, and clicking a mission to move it between incomplete and completed, in both directions.
- All new storage keys start with `adcom-mission-tracker:`.
- Opus 5.5 owns contracts, the mission and storage modules, review and integration. Sonnet 5.5 subagents write large, well-specified pieces (ports, views, tests), with one writer per set of files.

## Decisions made

| Area | Decision |
|---|---|
| Layout | Four tabs: Missions, Production, Events, Reference. Bottom bar on phones, top bar on desktop. A mission's calculator is its own page with Back. |
| Delivery | Rebuild existing features in the new design first, then add PDF features in phases |
| Calculators | New engine from the production spec, compared with the old calculator |
| Stack | React, Vite, TypeScript (strict), Tailwind, Radix primitives, Zustand. Vitest and Testing Library for tests, Playwright for browser checks. Latest stable versions, pinned exactly. |

**Mission layout (updated after review):** three containers in this order: Completed, Current, Upcoming. Events have rank subsections in Completed and Upcoming, with completion order kept within each rank. Completed still collapses, and its visible state is saved.

## Architecture

```text
client/
  index.html
  public/          admin.html, admin.js and the CSS they need, unchanged
  src/
    domain/        no React: missions, schedule, formatting, localization, assets
    engine/        production formula, event loop, goal solver, ranges
    storage/       prefixed keys, legacy migration, reset
    state/         Zustand store over the domain layer
    features/      missions, calculator, production, events, reference, settings
    ui/            design tokens and shared components
tests/
  golden/          captured mission order and click traces
```

- `vite.config.ts` builds `client/` into `dist/` using relative asset paths, so the app works at `/` and `/adcom-mission-tracker/`.
- Views use query parameters (`?view=production`, `?mission=<id>`) through a small history-based hook. Back works, no server routes are added, and it fits the existing URL style.
- Existing links keep working: `?mode`, `?rank`, `?event`, `?eventOverride`, `?timeOverride`.
- The small `config_adcom.js` and `config_ages.js` settings move into typed title configs. AdCom and Ages both stay fully supported.

### Reuse from the existing code

Port the logic, not the HTML:

| Area | Source in `public/mission-tracker.js` |
|---|---|
| Mission setup | `initializeEventMissionData`, `initializeMainMissionData`, `getMissions`, `initializeAbTestGroups` |
| Save loading and clicks | `loadEventSaveData`, `loadMainSaveData`, `updateSaveData`, `clickMission`, `advanceProgressTo`, `switchToNextAbGroup` |
| Schedule | `getCurrentEventInfo`, `getSoonestEventInfos`, `PriorityQueue` |
| Text and numbers | `bigNum`, `fromBigNum`, `parseLocaleNumber`, `getEta`, `initializeLocalization`, `describeMission`, `describeReward`, `getResearcherBasicDetails` |
| Assets | `resolveAssetPathByLegacyPath`, `mapThemeIdForAssetPath`, `getExperimentIconPathByRewardId`, replacing the runtime DOM rewriting with one explicit resolver |
| Researchers and tables | `getDerivedResearcherValues`, `getValueForResearcherLevel`, `getTradesForCost`, `getAirdropValue`, `getCapsuleDistribution` |

## Protecting the preserved behaviour

1. A capture script runs the current mission functions from `master` in a Node sandbox against every AdCom and Ages balance in the local `adcom-assets` data.
2. It records mission order per section, plus seeded click traces: complete, undo, refill, A/B switches, save and reload, and rank advance. Fixtures store mission IDs only, not balance data.
3. The new `domain/missions` code must match these traces exactly. Any difference fails the phase.

Rules captured include: a completed mission is appended to Completed; Current refills from the earliest remaining mission; undo removes the newest Current mission or returns directly to its rank, as it does today; and rank sections stay sorted by mission index.

## Storage

- Keys are copied mechanically: `main-Completed` becomes `adcom-mission-tracker:main-Completed`, and `Ages-main-Completed` becomes `adcom-mission-tracker:Ages-main-Completed`. Value formats stay the same.
- On startup, a known legacy key is copied only when its new key is missing. Legacy keys are kept for rollback, and the bare `surveyModalAck` is dropped.
- A known-key list covers `activeTitle`, `StyleConfig`, `IconConfig`, `ListStyleActiveConfig`, `CurrentMode`, `abTestGroups`, and the `main-*` and `event-<ms>-*` families, each with its optional `Ages-` prefix.
- Removing a value removes both its new and legacy key, so deleted data cannot be copied back.
- Reset All removes only tracker keys. It no longer calls `localStorage.clear()`, so other tools' data, including the leaderboard's `playerId`, stays intact.

## Where each feature goes

| Current feature | New home |
|---|---|
| Missions, rank controls, event rank details, A/B switch, scripted marker, ETAs, alerts | **Missions** tab |
| Mission modal: details, reward, scripted contents, calculator, completion time | Mission page, opened from a mission's reward button |
| Motherland, Event, game switch | Header switcher |
| All Generators, All Researchers, Trades | **Production** tab |
| Schedule, All Events, balance information | **Events** tab |
| Airdrops, Capsules, Scripted Capsules, Avatar Unlocks, Help, Keyboard Shortcuts | **Reference** tab |
| Theme, reset data | Settings sheet in the header |
| Advance to rank, rank arrows | Current section |
| Icon toggle, list view | Removed at the owner's request |
| Survey code and banner (expired 2022) | Removed |

Theme follows the system setting, with a saved manual override.

## Phases

| Phase | Work | Written by | Done when |
|---|---|---|---|
| 0. Setup | Create the branch, scaffold Vite, add tooling and capture golden traces | Opus | App builds; legacy page still runs from `public/` |
| 1. Core | Types, data loading, localization, formatting, assets, schedule, storage and mission logic | Opus: missions, storage. Sonnet: ports, tests | Golden traces and migration tests pass for all balances |
| 2. Missions | Design system, app shell, tabs, Missions tab, settings | Opus: design tokens, shell. Sonnet: components | **Review:** you check phone and desktop screenshots, light and dark, AdCom and Ages |
| 3. Calculators | Spec engine in a Web Worker, mission page, Production tab | Opus: engine. Sonnet: views, tests | Spec checks pass; every difference from the old calculator is explained |
| 4. Parity | Events and Reference tabs, build and Docker changes, then remove legacy `public/` files | Sonnet, Opus review | **Review:** every feature in the table above works in the Docker build |
| 5. PDF features | Custom propaganda, Store, airdrops in the result, trade calculator, event card icons, updated help, capsule table redesign, full-page avatars, segmented offline calculator, Spend/Collect by capsules and airdrops | Sonnet, one feature group at a time | **Review:** each group is committed and checked separately |

The Motherland capsule table stays out of Phase 5 until the evergreen capsule formula is known. The event capsule table is included.

### Engine rules from the spec

Common speed researchers set cycle time; other researchers multiply output. Warps use the online calculation. Nothing is bought during an offline period. Tied payouts run deepest first, because the measured effect is negligible.

## Required non-front-end changes

- `app.js`: serve `dist` instead of `public`. API routes are unchanged.
- `Dockerfile`: add a Node build stage, then copy `dist` into the runtime image.
- `.gitignore`: add `dist/`.
- `package.json`: add client scripts and dev dependencies.

## Not included

- Backend caching, compression and payload splitting, so first-load speed improves little until that work happens
- The `/api/import` security fix and admin page login, which remain open on `master`
- RevRush data ingestion, OAuth and cloud sync, and leaderboard integration
- Merging to `master`, and any staging site

## Verification

- `npm test`: golden traces, domain modules, storage migration and engine checks
- Migration test using a save snapshot containing every legacy key family, plus proof that unrelated keys survive Reset All
- Playwright smoke tests at phone and desktop widths, against local Express and `adcom-assets`: load both games, complete and undo missions, reload, switch modes, follow existing `?rank` and `?event` links, and run a calculator
- `npm run build` and the Docker build must succeed before Phase 4 closes
- Keyboard and contrast checks in both themes on the Missions tab and mission page

## Estimated effort

About 1–2 days of agent working time. Your three review points, plus any calculator differences that need a judgement call, will set the calendar time.
