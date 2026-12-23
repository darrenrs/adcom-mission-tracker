# New Tracker: Progress and Handoff

**Status:** Every public-beta workstream is implemented or has only owner-supplied input/validation remaining. A/F/D/E/G are done for this brief; B/H/C are implementation-complete with the specific owner-only items listed below. Help prose and in-game scenario values are intentionally deferred. Historical phase notes are retained; dated public-beta sections and `PUBLIC_BETA_HANDOFF.md` take precedence.
**Branch:** `new-tracker` is at `cdc54dc` (public beta plus the audit fixes; `public-beta` was deleted on 26 November). Rounds 8 and 9, the Help page and the bubble text are in it; the Planner layout is on `claude/heuristic-cartwright-38153b`. `master` has not moved and nothing has been pushed; the owner fast-forwards `new-tracker` after review.
**Beta:** https://azimuth.idlegametools.com/adcom-mission-tracker/, run from a separate VPS folder (see Beta deployment). The live tracker on `master` is untouched.
**Last updated:** 23 December 2026.

Start here when picking the work up, then read `PUBLIC_BETA_HANDOFF.md` for the work before the public beta. The plan history is in `PLAN_HISTORY.md` in the repo; the newest section is at the top. `deploy.yml` only deploys `master`.

## Dependency update (23 December 2026)

- `npm audit fix` cleared the 7 production warnings (axios, body-parser, follow-redirects, form-data, path-to-regexp, proxy-addr, qs), and Vite went from 8.3.5 to 8.4.5 for a critical development-server fix. `npm audit` reports 0.
- A clean production install (`npm ci --omit=dev`) starts and serves the pages, data and admin session route.
- Checks: typecheck and build pass; 977 units pass; browser suite 395 passed, 25 skipped, 6 failed because two test servers rebuilt the shared Vite cache at once right after the upgrade; with the cache rebuilt by one server, all Help and Game View tests pass (repeated 4 times). After changing Vite, run one test server first.

## Planner layout (23 December 2026)

The plan is the top section of `PLAN_HISTORY.md`. The calculations did not change.

- Steps have two rows, Play and Then, in fixed columns; choosing another option never moves the other controls. Phones use two columns in the same order.
- Planner times: `8:30` is hours:minutes, and a line under each box writes out how it was read or gives both formats. The calculator's Time left keeps `5:30` as minutes:seconds and writes it out while typed.
- "Run plan" replaces Calculate while the Planner is open, with its answer right below; Find best split shows its answer under its own button. The saved ETA is hidden meanwhile, never changed.
- The Planner's limits moved into a help bubble (new, wording not from the owner).
- Checks: typecheck and build pass; 977 units pass; browser suite 401 passed, 25 skipped.

## Help bubble text (23 December 2026)

- The owner wrote the bubbles for Game View (every section), Missions, Production, Researchers, Trades, Reference and Airdrops; no placeholders are left. Boosts and Leaderboard have new bubbles.
- Airdrops: the owner's text is in the bubble, and the line under the heading that said the old version is gone.
- Custom Objective: one intro line without a bubble, a bubble beside Target amount, and no "Enter a positive target amount" text. The generator link reads "Click to set custom objective".
- The Generators bubble no longer says that progress bars do not update values; it says running a generator is a simulation.
- Calculator, mission source, Capsule contents and Free capsule cycle bubbles are unchanged.
- Checks: typecheck and build pass; 971 units pass; browser suite 396 passed, 25 skipped, 1 load-only timeout (`game.spec.ts:165`, then 10 of 10 alone).

## Help shows "Coming soon" (22 December 2026)

- Help lists only topics whose file no longer contains `OWNER_HELP_PLACEHOLDER`, and says "Coming soon" while there are none (all 16 today). Finishing a topic's file publishes it with no code change. "Using the Missions page" is hidden with its unfinished topic.
- The owner confirmed that old saves are still deleted once the migration has verified the new ones, so putting the old tracker back would not bring back players' progress.
- Checks: typecheck and build pass; 971 units pass; browser suite 394 passed, 25 skipped, 1 load-only timeout (`game.spec.ts:217`, then 10 of 10 alone).

## Round 9: last fixes before release (26 November 2026)

The plan is the top section of `PLAN_HISTORY.md`; one Sonnet agent built it and Opus checked it.

- **Calendar:** every day of the event running now has the red border (not just today); no running event, no border.
- **Researchers:** rarity and game description, left-aligned, for each new researcher in a rank's Details and in Reference → Scripted (both views). In the Scripted table the whole text block, name included, is now left-aligned.
- **Generator details:** the "Custom objective" link is inside the centred block.
- **Future missions:** "Mark all missions up to this as complete?" / "This completes the N missions before and including …", and the chosen mission is completed too (`completeMissionsBefore(board, id, includeTarget)`).
- **Capsules:** "Max stacked frees" left Timers. The free capsule cycle box has the owner's explanation in a `?` and "You can stack up to N free capsules at once (M with Supreme Pass.)", without the brackets where the pass adds none (Motherland).
- **Airdrops** never start before rank 2 in any mode (`airdropCycles`), so the Airdrops table and science sources no longer show rank 1.
- **Dates:** no bullet before "(X left)"; in the event banner the time left is its own line.
- **Rewards:** science, dark science and gold amounts have no trailing "x" (`rewardAmountText` in `inputSteps.ts`; `scientist` counts as science); everything else keeps it.
- Files the last two rounds had left unformatted (six) are formatted; older unformatted files are untouched.
- The owner rebuilt `adcom-assets` and AdCom has its palettes again, so the In-Game theme tests pass. The rarity test now expects Motherland's fifth colour (the five Event cards), since Researchers lists every card.
- Checks: typecheck and build pass; 971 units pass; browser suite 393 passed, 25 skipped, 2 failed (that rarity test, phone and desktop), then fixed and `theme.spec.ts` rerun: 8 of 8 pass.

## Round 8: standardising the pages (26 November 2026)

The owner's review of the local build. The plan and the owner's four answers are the top section of `PLAN_HISTORY.md`. Four Sonnet agents built it in parallel, on separate files, and Opus reviewed and checked the result.

- **Shared:** every main page starts with an `h1` and a `?`; every `?` popover ends with "More help…", which opens Help at its topic (`?view=help&topic=…`). Help is its own page: no event banner, no current tab, a Back link. New placeholder topics: Game View, Production, Reference. The Missions "How to use" card moved into the Missions Help topic as "Using the Missions page"; `howToUseVisible` stays in the save format, unused.
- **Game View:** order is header, Active Missions, Resources, comrades/science/gold, Boosts, Generators. Generator pictures and count boxes are 44px on every width (desktop had been smaller because the control size drops to 2rem with a mouse). "Boosts" heading; the propaganda button is centred, not stretched. `?`s on Active Missions, Resources and Generators (Generators holds the progress-bar sentence). The automator popover shows the researcher's game description. The banner dates add " • (X left)" and wrap within 45% of the width so the title never collapses at 320px.
- **RevRush:** the effect text is the game's own localisation (confirmed). One block per active RevRush: title, dates • (time left), standard effects with a fixed ticked box, then premium effects with one shared premium box per RevRush, muted when off, ending "(Premium)". No label, collapsible section or rank labels. "Next RevRush starts in …" when none is active. Ages says "There are no RevRushes in this game." and never fetches a schedule.
- **Missions:** "All missions complete!" / "All missions complete, cheater!" (events). Completed event ranks get Details. Details shows "Missions: N" (every mission in that rank group, so rank 1 can exceed the balance's per-rank count because of choice missions), "Completion Reward(s)", "First Free Capsule" as reward tiles, and new researchers as portrait and name. Researcher popover: "First guaranteed at Rank N" / "in the first free capsule" / "in …".
- **Production:** the custom propaganda value is gone and a saved one is ignored. Researchers lists every card (100 in AdCom Motherland), including science, gold and trade cards; Max all / Set all to 0 act on all of them. Space between trades and trade researchers. Scripted capsule researcher text centred.
- **Custom Objective (owner answer 1):** a searchable, grouped picker with icons (combobox, anchored list, no modal; science and gold not offered), `?objective=<id>` preselects and saves a choice (removed from the URL once applied, so a reload keeps the player's later choice), and each generator's details has a "Custom objective" link.
- **Reference:** Timers renamed as asked, with the airdrop and ad cycle cooldowns moved in and the "Airdrop cycles" box and "First airdrops" removed. "Max stacked frees (Supreme Pass)" shows only where the pass adds capsules (not in Motherland). Airdrops is a table (icons, name, ad tick, weight %). The Airdrops tab uses the comrades icon and the calculator's clock format. Scripted shows each researcher's rarity.
- **Schedule (owner answer 3):** the red border marks only the event running now; the chosen event keeps the red background.
- **Settings:** Help, Theme, Save Management (Export/Import row, reset row), About (links on one line, © below), Debug (title@data version, leaderboard status and event count, RevRush status and entry count, build). The server now adds `DataVersion` to `api/data` from the asset service's status (validated, optional), so Debug reads e.g. `6bf5@6.59` once the Docker app is rebuilt.
- **Local asset data (not a code problem; fixed by the owner the same day):** AdCom's local data was regenerated on 26 November by an `adcom-assets` container built on 3 November, before palette export existed, so AdCom has no `palette.json` files and the six In-Game theme tests fail locally. Ages still has its palettes. Rebuild `adcom-assets` and run the AdCom update again to restore them; check the production asset service is on a build with palette export.
- Checks: typecheck and build pass; 968 units pass; browser suite 380 passed, 23 skipped, 7 failed (the six theme tests above, and `game.spec.ts:165`, which times out only under full-suite load and passed 156 of 156 in a desktop stress run of Game View and Production).

Owner decision (26 November 2026): no other tool uses `StyleConfig` or `activeTitle`, so the migration may delete them.

## Audit fixes after the public-beta run (21 November 2026)

An audit of the eight public-beta commits reran everything: typecheck, build, 960 units and 346 browser tests all passed as reported, no secret reached a commit and no test reads git history. These fixes followed, two commits on top of `public-beta`:

- **Formatting.** Several files had been written as long single lines (up to 896 characters). They are reformatted with Prettier 3.6.2 using the settings the earlier code already followed, now in `.prettierrc.json` (print width 140, single quotes, no trailing commas). Only files the public-beta work added or made much denser were touched. Format files you change with `npx prettier@3.6.2 --write <files>`; do not reformat whole older files.
- **Migration missed a key.** The live tracker's `surveyModalAck` is now an old tracker key. The migration test now lists exactly which keys are left (only `playerId` and other tools' keys), instead of trusting `oldTrackerKey`.
- **Unreadable saves were overwritten at once.** A save whose primary and backup both fail validation is now copied to `…v2:<name>:unreadable` before a fresh one starts, and Export includes it. If the copy cannot be written, that document is never overwritten during the session.
- **Admin sign-in could be locked out by anyone.** Rate limits were keyed by the socket address, which behind the reverse proxy is the same for every visitor. They now use `req.ip`, with Express's `trust proxy` set from a new `TRUST_PROXY` variable (`server/proxy.js`). The default, `loopback, linklocal, uniquelocal`, honours forwarded addresses only from a proxy on the same host or private network, so a visitor cannot forge one. The old `app.enable('trust proxy')` trusted any forwarded address. Behind Cloudflare too, `TRUST_PROXY` needs Cloudflare's ranges (see the README).
- **RevRush** reuses the asset status for a minute, shared by both titles, instead of asking the asset service on every request.
- **Planner options.** While the Planner is open, Online/Offline, auto-buy and comrades-only are switched off with a note, because the Planner ignores them (each step sets its own).
- README: `TRUST_PROXY`, and that `ADCOM_ASSETS_DATA` is needed outside the main checkout.
- Checks: typecheck and build pass; all 966 units and all 346 browser tests pass (22 width-specific skips).

Owner decision (21 November 2026): do not delete `PlayerId` or `playerId` at this time. The migration still copies the player ID but leaves both keys, with or without the `adcom-mission-tracker:` prefix, so they are the one exception to "zero old keys". The owner confirmed on 26 November that no other tool uses `StyleConfig` or `activeTitle`.

## Public beta G — in-game scenario worksheets and final audit (21 November 2026)

- Added `tests/scenarios/README.md` with 24 indexed recording worksheets and 480 intentionally empty recording cells, including 24 empty observed-result slots. No in-game amounts, levels, counts or observations were invented. Reference examples use current manifest balances (AdCom evergreen/fuspet-bal-32; Ages evergreen/architecture-bal-18); the owner records the actual measured version/event or substitutes a comparable live event later.
- Coverage includes short online and long offline runs, 30-minute/longer online-math warps, deep chains, Own/comrade-only/auto-buy, Collect, trade, unlock, both titles and Motherland/events, slow-cycle crit ranges, free/purchased RevRush boosts and a boundary-limit case, all three Custom Objective target kinds, offline-buy-offline, best split, eligible/ineligible/capped/reset welcome-back ads, custom propaganda and tied payouts/time-left behavior.
- Every worksheet records mission/goal, every tier/count, researcher levels, propaganda, comrades/rate, trades, cycle/time state, options, permitted purchases/rewards, ad/session/reset/window state and timestamped evidence. Recording rules prohibit unplanned purchases and unrecorded rewards. Instructions turn independently observed cases into frozen self-contained fixtures; known unsupported boundaries/session progression are labelled rather than treated as a matching oracle.
- Missing in-game values are explicitly deferred by the owner, not a blocker. The same applies to owner-authored Help text: E intentionally delivers placeholders. Welcome-back formula/session behavior needs the deferred measurement before it can be described as in-game validated.
- Final required checks: typecheck and production build passed; all 960 units in 40 files and all 346 browser tests passed, with 22 intentional width-specific skips. This documentation-only stream adds no implementation-mirroring test. The final working branch is `public-beta`; owner branches and Docker containers remain unchanged, no production migration or deployment occurred, and nothing was pushed.

### Workstream status at handoff

| Workstream | Status | Remaining owner input |
|---|---|---|
| A — Phase 6 | Done | None; history-free proof and independent fixtures recorded above/below. |
| B — admin | Partly done; implementation/stubbed validation complete | Five private Discord/admin variables and registered callback URI for live sign-in. |
| H — saves | Partly done; implementation/synthetic validation complete | A real exported owner save for the required real-save migration validation. |
| F — timing/saved inputs | Done | None. |
| C — RevRush | Partly done; enumerated effects and UI complete | Rules for any additional premium mechanics beyond the supported overrides. |
| D — Custom Objective/Planner | Done, with explicit documented limits | In-game scenario measurements are deferred with G; opt-in welcome-back/session assumptions are labelled. |
| E — Help/README | Done as the requested placeholder scaffold | Owner Help prose later. |
| G — scenarios | Done | Owner measurements later; empty values are intentionally deferred. |

## Public beta E — Markdown Help and developer docs (21 November 2026)

- Added lazy-loaded `?view=help`, reached from Settings, with an accessible topic index and thirteen repo Markdown files. Each file contains only its heading and `OWNER_HELP_PLACEHOLDER: owner to write.` The placeholder appearance is deliberately dashed/muted. No owner Help prose was authored and no primary navigation item or modal was added. Choosing the dedicated URL rather than a Reference sub-tab is the layout judgement call.
- Pinned react-markdown 10.1.0, with raw HTML disabled and safe default URL handling. Renderer tests cover authored headings/links/lists/emphasis/code and unsafe HTML/protocols. Topic/browser assertions adapt to remaining placeholders, so the owner can replace text without editing code/tests. `docs/help-authoring.md` describes that workflow. Markdown rendering is a separate lazy chunk.
- Rewrote README for the actual stack, local setup, Node/test dependency engines, every environment entry (including unused legacy device settings), separate main/admin builds, test stubs/checks, asset paths, private API/Discord configuration, isolated beta deployment, code map and timing/save/RevRush/Planner references. Contributor/license credits remain. Updated the progress file's active deployment/run guidance: admin is protected, `/api/import` is gone, and the autonomous run does not touch containers or deployment.
- Corrected Docker's frontend COPY inputs to include the build-time Vite stub module. A temporary build containing exactly those inputs built both frontend entries; its production JS contains no fake admin cookie. No Docker image/container was built, restarted or changed.
- Dependency observation: installation/audit reports seven advisories in the pre-existing Axios/Express dependency chains (two moderate, four high, one critical). No existing locked package version changed, and no reported package was added by Markdown. Dependency maintenance is outside this handoff's workstreams. Local Node 24.14 emits existing jsdom engine warnings; README recommends supported Node 22.23.x / 24.15+.
- Verified typecheck/build, all 960 units and the complete 346 browser tests (22 width-specific skips). Help screenshots at phone/desktop widths were inspected. Browser cases cover Settings navigation, direct URL, topic anchors, placeholder rendering and overflow.

## Public beta D — Custom Objective and Planner (21 November 2026)

- Production has a separate Custom Objective tab with balance-ordered industry resources, generator counts and comrades, excluding science/gold. A stable temporary Own mission reuses the existing calculator, shared counts/research/trades, options, cycle fields and per-objective results. The objective/amount is scope-saved in v2 plans. Basic mission calculators retain their three tabs and fields; a browser test proves no objective picker or advanced rows appear by default.
- Every calculator's Options now has a collapsed “For power users” section. Opening it exposes saved step rows and makes Calculate run the plan; closing restores ordinary ETA behavior. Advanced visibility is never restored automatically. Separate Worker requests keep searches off the UI thread and away from ordinary ETA requests. Draft changes/production edits invalidate pending results without changing typed counts or the saved plain ETA.
- The pure Planner runs online/offline segments in order, stopping by duration or an amount. Log-in actions buy up to a selected count, buy max of the deepest owned automated generator, or do nothing. All reduced resource, comrade and lower-generator costs are paid; duplicate costs are combined, unknown stocks fail closed, unlock conditions are checked and earned progress survives spending. Results show each log-in/end state, purchases, bonus and first target finish. Offline targets count at the log-in payout.
- WelcomeBackAdWatchData is present in both titles. Ads are opt-in per offline segment; the player selects the actual balance session and supplies watched count/reset phase. Eligible breaks apply the explicitly displayed selected multiplier to comrades earned, respecting the balance cap/reset and at least 30 minutes. Session/streak progression is not inferred. The formula/session behavior still needs the deferred in-game scenario check; the UI and `docs/planner.md` state this assumption.
- Best split shows a concrete plan, with at least 1,800 seconds per segment and an exact total. It compares equal/skewed starts and bounded pairwise refinements, reporting candidates and resolution rather than promising a global optimum. Judgement limits: 1,600 candidates, 16 log-ins, 48 manual steps, one year; unfinished candidates use remaining online ETA and then capped target progress. The final log-in is included in the requested count.
- Known limits explicitly shown/documented: average production rather than carried cycle/crit samples; fixed current RevRush multiplier across segment boundaries (the handoff permits this); the selected industry is assumed unlocked; no inferred trades/card upgrades. The RevRush calculation note opens the Planner. The basic calculator remains the ordinary estimate while advanced controls are closed.
- Typecheck/build, all 957 units and all 342 browser tests passed (22 width-specific skips). Both layouts were inspected. New cases cover all objective kinds, shared/saved counts and targets, collapsed isolation, saved offline-buy-offline steps, cost subtraction, until-amount stops with an opted-in bonus, and constrained best split. Updated the old Production-tab expectation to include the new tab; the basic calculator expectation remains unchanged.

## Public beta C — RevRush effects (21 November 2026)

- Added a bounded, rate-limited server client using only the private RevRush environment variables, exact asset data version, ten-minute title/version cache and joined in-flight requests. The parser whitelists the frontend shape; safe unavailable responses disclose no upstream configuration. Vite has its own route stub, and ten direct HTTP tests cover parsing, versioning, caching, concurrency and failures.
- A sanitized 21-event fixture and a security guard reject URL-like text and the configured token without printing it. UTC windows, placement, rank gates, paired premium replacement and unpaired free effects are tested. Per-game premium purchases persist in v2 saves.
- Shared adjusted balances apply propaganda, free capsule and warp cooldowns, and airdrop flags/limits/weight/reward coefficient D to Game View, calculations, mission sources and Reference. Other effects use the game's localized sentences for display. EXAD6/EX210 never stack. A small researcher popover supports a custom positive propaganda override, respecting the on/off switch.
- Game View shows the active/next window, countdown, free/premium effects and purchase switch. Calculator fingerprints change at window edges and purchase changes. Ordinary ETAs explicitly hold the current multiplier across a window; custom overrides remain independent. The Planner link is completed in D. See `docs/revrush.md` for the supported overrides and limits.
- Judgement calls: apply automatic LTE effects only to the selected running scheduled event, excluding historical/future/preview balances; unknown enable conditions fail closed; unsupported variables are display-only. No further premium mechanics were invented.
- Typecheck/build, all 925 units and the complete 332 browser tests passed (22 width-specific skips). Phone/desktop screenshots inspected; browser checks cover premium persistence, custom overrides, upcoming windows and expiry.

## Public beta F — timing and remembered inputs (21 November 2026)

- Removed Import Counts, its note and unused field plumbing. Counts remain as typed and are never advanced automatically. The pure engine projection helper remains for D.
- Calculator options persist in the scope's v2 calculator field. Time left is saved as an absolute cycle end when valid text is typed, reconstructed on reopening and displayed empty after expiry. A field being edited keeps its draft; invalid drafts stay red after blur/countdown ticks and do not overwrite saved values. Expired end instants are ignored until a later edit/reset rather than restarting cycles.
- Each mission's saved result holds its submission instant, finish, stable value fingerprint and range. Reopening shows ETA/finish/calculated time and identifies changed inputs. Changes keep the prior finish until that mission calculates again; invalid edits preserve it. Finishes after event end are labelled, elapsed ETAs say Complete?, and unrepresentable Date finishes remain display-only durations. Completion removes ETA/result, undo does not restore them, and bulk actions give newly completed missions one action timestamp while retaining earlier timestamps.
- The visible calculator alone recalculates after 600 ms without edits in the existing Worker; manual Calculate and Enter still work. Stale replies are ignored, reopen/countdown ticks do not submit work, and no list/background calculations or outdated badges were added. Deepest live event chains (9 tiers, offline, 1e250 target, known-cycle ranges) measured 11.0 ms AdCom / 8.7 ms Ages before enabling debouncing. Performance cases assert meaningful results without flaky duration thresholds.
- `docs/timing.md` inventories save timestamps, setters/readers, expiry, event-end behavior, UTC/local display, leaderboard/admin clocks and transient animation clocks. Judgement calls: 600 ms debounce; preserve saved ETAs after an event ends with an explicit calculator note; past cycle end instants may remain inert in the document; impossible authoritative calculations clear a prior ETA.
- Verified typecheck/build, all 906 unit tests and all 326 browser tests (22 width-specific skips). Phone/desktop calculator layouts were visually inspected. Browser checks include remembered results/options, countdown expiry, invalid draft retention, no recalculation on countdown ticks and result deletion on completion. Existing Enter tests now expect the intentionally restored result after reload.

## Public beta H — versioned local saves (21 November 2026)

- Three primary JSON documents (`adcom-mission-tracker:v2:settings`, `…:adcom`, `…:ages`) replace scattered keys. Each game contains Motherland and all event scopes with consistent shapes, plus rank, mode, A/B groups and future premium selections. Documents have schemaVersion/updatedAt and deep validation; unsafe object keys, non-finite numbers and excessive nesting are rejected. Calculator preferences, cycle ends, saved results and plans have explicit places for F/D.
- The one-time migration is isolated in `storage/migration.ts`. It covers prefixed and unprefixed keys, every documented scope field and all Motherland ETA ranks. Prefixed values win; custom researcher levels become zero; explicit propaganda off survives. It writes every document, reads back and validates exact content, then deletes every old tracker key. Tests prove failure on the second write or read-back deletes none, rolls back newly written primaries and retries next load. Failure-session writes remain old-format inside the migration module only. The unrelated leaderboard `playerId` is copied once and left intact for that other tool.
- Previous good copies are kept after verified writes and used to recover corrupt primaries, with visible notices. Private/quota failures preserve in-memory play. Game JSON is measured in UTF-8 and trimmed oldest-ended-event first above 1,048,576 bytes; Motherland and running/future events are protected. Backups are omitted when either game copy exceeds 524,288 bytes, avoiding a conservative UTF-16 footprint around 6 MiB for two maximum-size games plus backups; primary-only maximum is about 4 MiB plus settings/key overhead. `docs/saves.md` explains the design and limits.
- Settings offers Export save and validated Import save with both games previewed, inline Replace saves/Cancel, transactional replacement and read-back. No new modal. Phone/desktop layouts were visually inspected. The store now uses typed settings/game/scope operations; all browser storage access is inside the storage modules. The deprecated unauthenticated `/api/import` route is removed from source. No deployed service was changed.
- Tests: all 897 units and 318 browser tests pass (22 width-specific skips); typecheck/build pass. Migration fixtures cover every key family, precedence, cleanup ordering, half-write/read failure, retries, backup recovery, malformed imports, import rollback, non-ASCII sizing, trimming and storage denial. Browser fixtures were updated to describe complete legacy saves and seed the old leaderboard ID before first migration.
- Judgement calls: full backups stop at 512 KiB to leave quota headroom; shared other-tool keys remain untouched; missing completed-list visibility follows the prior store rule (collapsed when completions already exist). Real-owner-save validation remains below.

## Public beta B — private data administration (21 November 2026)

- A separate Vite/React `admin.html` entry replaces the copied Bootstrap page and legacy CSS. It shares tracker fonts/tokens, shows only sign-in before authentication, then each game's version/last update, update form, refresh and sign-out. Running, failed and background-timeout states are inline. Asset passwords are cleared after a request and never saved.
- `server/admin/routes.js` implements Discord authorization-code sign-in (`identify` only), a signed httpOnly one-use state cookie, signed one-hour admin sessions, allowlist enforcement on every protected request, session-bound CSRF for writes, bounded upstream requests and separate sign-in/update rate limits. Cookies are Secure for HTTPS and retain deployment mount paths. Upstream errors/credentials are not returned or logged. There is no production stub-login switch.
- `ADMIN_STUB=1` is Vite-only in Playwright. Seventeen direct handler tests cover authorization, OAuth state replay/mismatch/expiry, allowlist, signed-cookie tampering/expiry, CSRF, rate limits, update forwarding/failures/timeouts and safe errors. Four browser scenarios run at both widths; phone/desktop screenshots were visually inspected.
- Typecheck, production build, 886 units and the full 312 browser tests passed (22 width-specific skips), verified from a copy containing exactly the staged commit. Fixed two preexisting geometry-test races by waiting for dynamically loaded banner image dimensions/font metrics before taking measurements; assertions remain unchanged. One separate leaderboard loading timeout passed on rerun, and the final full run passed.
- Judgement calls: session lifetime is one hour; OAuth state lifetime ten minutes; sign-in is limited to ten requests per fifteen minutes and updates to five per minute. Rate limits use the socket peer, preventing forged forwarded-IP headers from bypassing them. Version strings are identifiers; the asset server's password remains an update input in addition to Discord authorization.
- The README lists all five new admin variables. `/api/import` is intentionally removed in H, the next workstream. No Docker container has been rebuilt or restarted.

## Blocked, waiting on the owner

- **C, additional premium mechanics only:** specify which premium effects beyond the enumerated supported overrides should change calculations, and their rules. All effects explicitly listed for application in the handoff are implemented; remaining variables are displayed in game wording.

- **H, real-save validation only:** provide an exported copy of the owner's existing tracker localStorage/save data. No real owner save was included in this checkout. The migration and failure handling are verified with exhaustive synthetic fixtures and the existing browser saved-game cases. No migration was run on idlegametools.com.

- **B, live sign-in only:** provide `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_REDIRECT_URI`, `ADMIN_DISCORD_IDS` and `ADMIN_SESSION_SECRET` in the private environment. Register the exact OAuth callback URI for each local/beta/production deployment. The signing secret needs at least 32 random characters. All are missing locally. The implementation and stubbed checks are complete; no credentials need to be sent in chat.

## Public beta A — test independence (21 November 2026)

- Working branch: `public-beta`, from `new-tracker` at `23a2f8e`; no push or movement of the owner's branches.
- Final legacy comparison: all 1,456 tests passed. No unexplained differences. Preserved intentional changes: exact decimal amount parsing; shared whole-number formatting; approved event names; trade calculators; rank capsule counts; researcher corner icons; generator rates shown as readable numbers; safe localization/Object-like keys and malformed UTF-8; configurable local image mount paths; invalid/empty schedule handling; jump-to-rank completing only the required missions; analytic online projection versus legacy's undershooting one-second steps; offline Own goals paying generator costs that legacy ignored; propaganda on for new saves. Existing owner-confirmed capsule rounding and Supreme odds remain covered by their domain tests.
- Removed ten legacy comparison files, their VM/git-show harness, the additional projection comparison against legacy, capture script and `golden` package command. Millions of generated comparisons are replaced by 78 explicit regression cases plus live-balance mission rules, retaining analytic engine tests, owner-confirmed domain cases and all 436 frozen mission traces. Total unit tests: 1,456 → 869. Frozen Missions/Ranks are committed in `tests/fixtures/mission-balances.json`; asset updates cannot change their expectations. Live checks use `tests/support/liveAssets.ts` and require both titles' assets.
- Verified typecheck, units, production build and full Playwright. A temporary repository in `/private/tmp` with no commits, no `master`, no legacy root `public/`, a real `npm ci`, explicit assets path and its own Vite server passed 869 units and 304 browser tests (22 width-specific skips). Server reuse was explicitly disabled for that proof. The original checkout's known density popover flake passed when rerun alone at both widths; the isolated full suite passed without a rerun.
- Judgement call: retained captured trace hashes and frozen inputs as historical regression evidence, with no recapture step. Retained analytic projection checks because the Planner can reuse the projection helper.

## Next step

1. Review local `public-beta`, its eight workstream commits and the audit fixes on `claude/heuristic-cartwright-38153b`, then fast-forward `public-beta` to it; use the status matrix and dated entries above. Nothing was pushed, deployed or merged into an owner branch.
2. Configure the five private Discord/admin variables and exact OAuth callback URI for live admin sign-in. Do not put secrets in chat or the repository.
3. Provide an exported real owner save for a migration fixture/check. Synthetic failure/rollback coverage is already complete. No production-origin migration is authorized by this run.
4. Decide which additional premium RevRush mechanics should change numbers, with their rules. The handoff's enumerated overrides are already applied; the remaining variables are displayed.
5. Write the Help Markdown and later fill the in-game worksheets, including welcome-back formula/session/reset observations. These are intentionally deferred, not unfinished scaffold work.
6. After review, the owner fast-forwards `new-tracker` to `public-beta` and decides whether/when to push or deploy the isolated beta. `new-tracker` is still at `23a2f8e`.

The older in-game calendar icon request and historical phase questions remain outside this brief.

## Ground rules from the owner

- Public beta work stays on an isolated branch from `new-tracker`; the owner fast-forwards after review. Nothing goes to `master`.
- The plan comes before the code. Phase reviews are the owner's call.
- The frontend is React and Vite. Do not reopen that decision.
- Clicking a mission moves it between incomplete and completed, in both directions. Lists always follow the balance's internal mission order.
- Old tracker links are not supported. This is a total revamp, and legacy code should be kept to a minimum.
- The game's screenshots show how it presents information. They are not a request to copy its visual style.
- Avoid modal-heavy layouts. The page should look like 2026 without confusing players. The future-mission confirmation is a modal the owner asked for.
- All storage keys start with `adcom-mission-tracker:`.
- When a lot of code is being written, Opus may hand it to Sonnet subagents to save usage.
- No test may depend on a previous commit's code once development is done. Pinning the comparison tests to an old commit is not acceptable. See Phase 6.

## Phases

| Phase | Work | Status |
|---|---|---|
| 0. Setup | Branch, Vite, tooling, golden traces | Done |
| 1. Core | Domain logic, storage, mission logic | Done |
| 2. Missions | Design system, shell, Missions tab, settings | Done and reviewed, with changes below |
| 3. Calculators | Engine, calculator on mission pages, Production tab | Done. Owner found display issues still to fix |
| 3b. Layout brief | URL scheme, rank in the top bar, Game View tab, Production rework | Built. Owner review pending |
| 3c. Leaderboard brief | Leaderboard tab, Schedule and All Events pickers, Game View, Production, Trades and calculator polish | Built. Owner review pending |
| 4. Parity | Reference tab, balance information, remove legacy `public/` files (the Docker build is done) | Not started. Owner review afterwards |
| 5. PDF features | See the list under Phase 5 | Not started. Each group reviewed separately |
| 6. Test independence | Independent regression fixtures and live balance rules | Done on `public-beta` (21 November) |

### Phase 4 scope

- **Events tab:** dropped. The Schedule and All Events pickers (Phase 3c) cover the schedule and every event. Balance information has no place yet; ask the owner where it should go.
- **Reference tab:** airdrops, capsules, scripted capsules, avatar unlocks, help. Its placeholder is `client/src/features/reference/ReferencePage.tsx`.
- **Build:** done 5 November for the beta. `app.js` serves `dist`, the Dockerfile builds the app in its own stage, and `admin.html`, `admin.js` and `missions_base.css` moved unchanged to `client/public/`. The legacy page is no longer served.
- **Cleanup:** remove the legacy files in `public/`, but only after every feature has moved over. `npm run golden` reads legacy code from `master`, not from `public/`.

### Phase 5 scope

Custom propaganda value, Store section, airdrops in the result, trade calculator (treat Trade missions as Collect), event common and rare card icons, updated help, capsule table redesign, full-page avatars, segmented offline calculator, and Spend/Collect by capsules and airdrops.

The Motherland capsule table stays out until the evergreen capsule formula is known.

### Phase 6 scope

Legacy comparisons stay in use through Phases 4 and 5, because they prove the ports are right. They end with development. Two things depend on legacy code today:

- `tests/legacy/` reads `public/` from `master` through `git show` every time it runs, so these tests break when the new tracker reaches `master`.
- `tests/golden/mission-traces.json` is already a stored file, but `npm run golden` recaptures it from `master`, and `tests/golden/missions.test.ts` tells you to do that when a balance changes.

The work:

1. Do one last full run against legacy, and explain any difference.
2. Replace the comparisons with tests that hold their own inputs and expected values. Keep representative and edge cases, not the millions of generated ones.
3. Freeze the Missions and Ranks data the mission traces need into the repo, so a balance update in `adcom-assets` cannot fail them.
4. Add rule-based mission tests that run over the live balances, so new events are still checked without any capture step.
5. Delete `tests/legacy/`, `scripts/capture-golden.mjs` and the `golden` script in `package.json`.
6. Confirm the suite passes on a checkout with no `master` branch and no legacy files in history, such as a fresh copy of the tree.

## Decisions from reviews

**Missions layout**
- Missions sit in three containers, in this order: Completed, Current, Upcoming.
- Events have rank subsections in Completed and Upcoming. Motherland has no subsections.
- Every list displays in the balance's internal mission order, never by completion time. Saves still record completion order, so old saves and rollback are unaffected.
- The mission page has no complete or undo button. Missions are only toggled from the list.
- Rank lives in the centre of the top bar with a progress bar. Tapping it opens the arrows and rank input. On phones the mode selector shrinks to its icon.
- Motherland moves freely between ranks. Events only move forward, and `>` or the input marks earlier missions complete.
- A collapsible "How to use" card sits above Completed with four bullets. Its hidden state is saved. The removed help content will be restored later by the owner, by hand.
- The grid goes up to four columns from the 1536px breakpoint, and the page width is 1440px.

**Behaviour**
- The mission icon toggle and list view are permanently removed.
- Clicking a future mission opens a confirmation to complete everything before it. In Motherland this covers only the rank on screen.
- A calculator badge on the capsule appears only on missions that have a calculator.
- Capsules and A/B switches stay usable on future missions, as in legacy.

**URL**
- `title=adcom|ages` and `mode=evergreen|lte` always show in the URL. `rank`, `view` and `mission` stay.
- `at=<millis>` opens the schedule entry running at that time. `balance=<id>` previews an event with no schedule entry, and its progress is temporary.
- Modes are `evergreen` and `lte` internally. Saved keys and values still say `main` and `event`, so saves keep working.

**Game View**
- It is the default tab. Only the generator bars move. Numbers change only when typed.
- The green generator box opens the generator's details panel, with an (i) after the name (8 November; it was a plain label before, and had a separate (i) button).
- Own missions link to the entered amounts, in both directions. Other missions save typed progress per mission, under `MissionProgress`, and the calculator's Mission Progress field shares it.
- Mission cards stack on phones and sit three across from 640px, because the capsule beside the requirement leaves too little width on a phone.
- Beta placeholders until the owner decides: generators show base output for all owned per cycle, or per second under a 0.5s cycle. Unlock missions use a typed 0/1.

**Production and other**
- Generators show one column per industry from `md` up. Researcher cards are about 75% of their old size, with Max on each card plus Max all and Set all to 0.
- Custom researcher values are gone. Saved custom levels load as 0.
- Propaganda starts on. An explicit off in a save stays off.
- GitHub, Privacy, Terms and the build id are in Settings. The footer keeps only the fan content notice.
- Only plain Up and Down remain as keyboard input.

**Leaderboard (AdCom only)**
- The tracker's Express app proxies Hyper Hippo's leaderboard API (`server/leaderboard/`), with the archiver's rate limits. Events are cached 10 minutes and the full board 1 minute per event. Player results are never cached (owner, 8 November).
- `GET /api/leaderboard/events` always answers 200; without a token it returns no events, so pages load cleanly. `npm run dev` uses the Docker app's real routes. The browser tests set `LEADERBOARD_STUB=1`, so Vite answers the event list with "none" and live events never reach them.
- The tab appears only for a started AdCom event the API knows. Rewards come from the schedule's `LteLeaderboards` and `LteShortLeaderboards`; events missing from the schedule show no rewards.
- The PlayFab ID is saved as `PlayerId` and copied once from the old site's `playerId`.
- Not verified live: fixtures are synthetic. The per-player call uses `topCount=25`; if Shortboards come back truncated, set `LEADERBOARD_PLAYER_TOP_COUNT=9999999`. The full-board call has a 30 second timeout.

**Schedule and events**
- Events come from the schedule file and the leaderboard API, matched by theme with starts within 24 hours. Either source can add an event. Cycle events now carry leaderboard ids too.
- The whole schedule file is read, with no history window or cap (8 November): AdCom has 659 events from May 2019, Ages 262 from November 2023. A two-year window had left 197 leaderboard events from August 2022 to November 2024 showing "Schedule file: not found". The event list opens scrolled to the selected day; only the list scrolls.
- Calendar days step by date, not by 24 hours (`domain/calendarDays.ts`, 8 November). Across a daylight-saving change, adding 24 hours landed at 1:00 AM or 11:00 PM, so an event running over the change lost its icons on the days after it (Winter Motherland had none on 10 March 2025 in US time zones).
- The mode menu has Motherland, the live event, Schedule (react-day-picker calendar with an event list) and All Events (every balance by name, opened as a preview). The Events tab is gone.
- AdCom has no calendar icon in its assets; a plain icon stands in until the owner adds one. Event colours now come from the game (see Event colours below).

**Density pass (7 November, after beta feedback)**
- Controls use a size token: 44px on touch screens, 32px with a mouse (`h-control`, `size-control` and so on in `styles.css`).
- Explanations and details live in small anchored popovers (`client/src/ui/HelpTip.tsx`, `InfoPopover.tsx`). There are no new modals.
- On wide screens the tabs share the header row. The rank controls open in a popover.
- Tab moves straight between number fields: steppers, help, info and card buttons have `tabIndex={-1}`.
- Measured at 1280×800:
  - Calculator Researchers tab: 1,917px to 500px.
  - Generators tab: 1,274px to 216px.
  - Calculator start: 406px to 207px.
  - Game View: 2,197px to 1,067px.
  - Pinned bar: 101px to 56px.
- Height limits and Tab order are checked by `tests/e2e/density*.spec.ts`.
- Small compromises:
  - Game View industry buttons are 36px wide on phones, so five fit at 320px.
  - Mission progress and reward buttons on Game View still take Tab focus, but none sits between the number fields.

**Beta feedback round 2 (7 November)**
- The event banner fills the top of every page under the navbar (`shell/PageBanner.tsx`), with the balance name in Oswald (`@fontsource/oswald`). It costs about 300px of height on every page, by the owner's choice.
- Game View: stock titles ("Comrades • x/sec"), an Active Missions heading, the active resource grouped with its amount, and generators always in one column.
- Amount fields accept scientific notation and full digits, read KKK as KFC, and settle into game format on leaving the field. All fields share `ui/inputStyles.ts`.
- Researcher portraits are 2x tall in a 3:4 shape. Borders are solid, coloured by rarity. The generator info panel shows the automator's level and effect. Mission cards are 32% shorter.
- Schedule: Today button, event icons in day cells, the chosen event's range highlighted (click selects, Open navigates), two source dots per event, and `at=` uses the exact start.
- Settings shows the leaderboard connection status and "© 2026 Idle Game Tools". An MIT LICENSE now exists, keeping the original 2019-2022 authors' notice.

**Fields (7 November)**
- Body text is Barlow; every typed field is Inconsolata (Geist Mono until 8 November). Invalid fields turn red with no visible warning text.
- Negative numbers are invalid everywhere except typed mission progress (the calculator's Mission Progress field and Game View's progress for non-Own missions). Players use negative progress to stand in for another goal; remove this exception once custom objectives exist.

**Round 3 (7 November)**
- Up/Down steps by magnitude: 1 below 100, then 10^(digits − 2), with the smaller step down from an exact power of ten and snapping onto the grid (`stepAmount` in `client/src/domain/inputSteps.ts`). Researcher levels and trade costs keep their own steps.
- Infinity and NaN are never valid; generator counts must be whole below 2^53.
- Calculator fields are one column under Generators, Resources and Comrades, inside a form, so Enter calculates.
- Researcher pictures fill their 3:4 box with `object-cover`.
- Game View: larger stock titles, count box under each generator picture (fits "999.99 AAAAA"), ms/μs cycle times, and a manual cycle whose timer counts down and resets.
- The calculation time search now reaches 1e300 seconds, so "cannot finish" only means nothing produces.

**Leaderboard rework (7 November)**
- The server adds `avatarId` and `lteRank` for the player and each Shortboard entry, from upstream `resolvedPlayers` `customData`.
- A new `GET /api/leaderboard/:guid/stats?player=<id>` returns the rank distribution, average rank and trophy sum, built from the cached full board with no extra upstream calls. Its `players` count covers only players reporting an event rank.
- Page order: PlayFab ID box; a card grid (avatar and name spanning three rows; Global Position and Shortboard; Trophies and Player Rank; Joined and Last updated across both); Global and Shortboard tables side by side on wide screens; then Rank Distribution with "Cumulative trophies" and a Chart.js 4.6.1 bar chart.
- The marker sits in its own column beside the global table, positioned from measured row positions (`markerPlacement` in `leaderboardView.ts`). It doesn't use fixed pixel constants; the old site broke when commit `b8d7bed` restyled its rows. The global table never scrolls inside itself.
- Shortboard rows highlight on hover and show avatars, via the `common` balance's `Avatars` `VisualKey` mapped to `shared/avatars/<key>.png`.
- Not yet checked against a real PlayFab ID.

**Leaderboard freshness (8 November)**
- Show results always asks again, even for the saved ID. The previous results stay on screen until the new ones arrive, and the button is disabled meanwhile.
- The server sends `fetchedAt` and `boardFetchedAt` (stats send `boardFetchedAt`). The details card shows "Fetched at … · global positions as of …", with seconds.
- "Last updated" is still the time the game last reported the player's score, which the tracker cannot speed up.

**Round 4 (8 November)**
- Short event names (top-left button and mode menu) come from `getBasicLteName` in `domain/schedule.ts`: strip `-bal-N`, apply `themeIdOverrides` (Ages), then the hard-coded `themeIdTitleOverrides` in `domain/titles.ts`, else capitalise the theme id. They do not come from the game's text; full names do (`lte.<theme>.name`). A new event with no entry shows its capitalised theme id. The owner renamed Pet Show, Mini MLG, Mini Potato Factory, State Science, Vehicle Show, First Contact and Monster Hunt; `client/src/domain/eventNames.test.ts` holds the whole approved table, and `tests/legacy/harness.ts` lists the deliberate differences from legacy.
- Schedule: the calendar and the list each take half the width from 1024px. Today sits between the month arrows (a custom day-picker `Nav`). The month name has 12px more left padding. List dates show the year; banner dates don't.
- Banner: 280px tall on desktop (was 352px, from 1024px; phones and tablets unchanged). Title and dates share a top-aligned row; the description spans the full width underneath. It is the shared banner, so every page changed.
- Game View stocks: titles use the mission label style (`text-sm`, medium, normal colour), centred. On phones the icon moves into the title row so each field gets the whole box (98px instead of 70px), and the fields condense Inconsolata to 75% width so "999.99 AAAAA" fits; that needs the font's width axis (`inconsolata/wdth.css`, about 46KB more). On phones the whole comrade title row is the Trades shortcut, to keep a 44px tap target. The third stock uses the game's name for `gold`, so Ages shows "Gems".
- Game View resources keep the game's industry order; the active one widens to hold its amount field.

**Event colours (8 November)**
- **adcom-assets** (on `main`, `2d86cb1` then `ace326c`, which dropped the unused `version` field; pushed and deployed): `app/steps/palette.py` reads each balance bundle's colour MonoBehaviours and writes `palette.json`, which finalize copies to `data/<title>/<balance>/palette.json`. One palette per balance; the game has no light or dark variants. AdCom's fusion events take their panel colour from the shared `fusion` bundle, by name. Motherland's palette also carries the shared rarities from `common`. The VPS needs an adcom-assets deploy and a pipeline run before the beta gets palettes.
- **Server:** `/api/data` adds `Palette` by balance id (`server/palettes.js`). A missing palette is skipped.
- **In-Game theme:** the fourth Theme choice, saved as `StyleConfig = ingame`. `domain/eventColours.ts` derives the colours:
  - The base comes from the panel colour: a dark panel gets the dark base, a light one (the fusion cream) the light base.
  - The panel colour is mixed into the canvas, surface, raised and line colours in OKLab, each mix backing off until body text keeps 7:1 and muted and status text 4.5:1.
  - The event accent (`Secondary`) is moved in lightness until it reads on every background and carries button text. It's skipped when it equals the standard button colour (all of Ages, the rank-up events, Motherland) or is nearly grey (Winter); then the tracker's accent stays.
  - Without a palette, In-Game behaves like System.
- **Researcher cards:** portrait backgrounds use the game's rarity colour whenever a palette exists, whatever the theme. Without one they keep the old Tailwind colours.
- **Tests:** `tests/fixtures/palettes.json` holds all 48 exported palettes (AdCom 6.59, Ages 1.36), so the colour tests need no asset server. `tests/e2e/theme.spec.ts` needs palettes in the local asset data.

**Round 5 (9 November)**
- **Tabs:** they join the header only from 1280px; from 640px to 1279px they share the row under the header. Nothing scrolls. Before, the header copy scrolled from 1024px to about 1150px once the late Leaderboard tab loaded (AdCom needed 605px of 478px at 1024px).
- **Fields:** 14px on every device and never condensed. `ui/iosZoom.ts` adds `maximum-scale=1` to the viewport tag on iOS only, which stops iOS zooming into fields under 16px but not pinch zoom; Android keeps the plain tag. The default side padding moved to `.field` in the base layer, so a `px-*` on a field now wins (as a utility, `px-2` beat any smaller padding).
- **One number format** (`formatAmount`, `roundAmount`, `amountValue`, `settleAmount` in `domain/inputSteps.ts`), used by every amount field, the trade costs, researcher levels and the rank box:
  - Whole numbers with separators under 1 M, then up to two decimals and the power.
  - Fractions round (owner, 9 November): `12.5` saves and shows `13`, `1234567` saves `1,230,000` and shows `1.23 M`.
  - Leaving a field or Enter always settles it. Junk and negatives stay red, except mission progress.
  - Time-left fields are durations and keep their own format.
  - Rounded trade costs still read back as the right trade count on all 17,926 AdCom trade levels.
- **Mission text:** every amount uses the format ("Spend Dark Science (1,200)"). The legacy comparisons put legacy's text through it first (`missionAmountsInFormat` in `tests/legacy/harness.ts`), and the trades comparison does the same for saved costs.
- **Game View:**
  - Comrades per second sits muted under the comrade field; the three stock boxes share a subgrid, so titles, fields and footers line up even when "Dark Science" wraps.
  - "999.99 AAAAA" fits at 360px.
  - A "Generators" heading.
  - Generator rows are a two-row grid: the picture and bar at the mission progress bar's height, then the count, name box and card button at one height, lined up under them.
  - Every bar shows its timer on the left: running cycles from 1s count down in step with the fill, shorter ones show the cycle time, idle bars show the base time.
  - Mission cards are 44px, so the capsule, its ring and the calculator badge fit.
- **Missions:** rows are 44px with a mouse too (the capsule and ring are 40px), and the reward button keeps its own 48px width (`min-w-control` beat `min-w-12`). No line under "Upcoming".
- **Researcher cards** (Production, the calculator and the Trades tab):
  - 4:5 portrait with the industry icon top left (`multi-industry.png` for several) and the generator icon top right (`researcherCornerIcons`).
  - The portrait opens the details; the (i) is gone.
  - The level is an `x / y` bar under the portrait.
  - Middle, top to bottom: name, rarity (`researcher.rarity.<id>.name`), effect, then "To next:" on the cost line.
  - Right: plus, level field, minus.
  - `getResearcherTargetIconUrl` is gone; its legacy comparison now checks the corner icons.
- **Leaderboard:**
  - The cards are centred, with a larger avatar and name, the trophy icon (`common/trophy.png`), "Player Rank 12 / 21", "Place 2 / 25" (owner's wording) and a "Timestamps" heading.
  - Places are ordinals with raised suffixes, as on the old site (`ordinalSuffix`).
  - Both tables highlight rows on hover, and the player's row uses the accent tint, which shows in both themes. Move-up rows have the old site's diagonal stripes (`.trophy-delta`).
  - Shortboard: 40px rows with a 40px avatar and no wrapping, so on phones the table scrolls sideways in its box; a Rank column; "Global" became "Place", with the top percentage over the ordinal.
  - Shortboard rewards of type `Researcher` (random cards of a rarity, places 10, 13, 15 and 17–23) now show as `5x` with the rarity's card icon. `describeReward` had no case for them.
  - Rank distribution: axis titles "Rank" and "Player Count", column-wide hover, and the body font. From 1024px it sits in the left column under the Global table, so it no longer waits below 25 Shortboard rows.

**Trade missions (9 November)**
- The first of the owner's two next features (the other is the Reference tab; the plan is the newest section of the plan history). Trade missions now have a calculator; Collect Cards, Collect Science, Upgrade Cards and Spend Science wait for the owner's decisions.
- A trade mission counts trades from when it appeared, so its cost depends on the trades made before it. The calculator's Trade box asks for the trades made since the mission appeared (the same typed progress Game View shows) and the next trade's cost (the same saved field as the Trades tab).
- `tradeMissionCosts` (`domain/trades.ts`) gives each remaining trade's cost, CostMultiplier × CostExponent^(count + i), and their total. It returns null past the trade's `MaxLevel`, and the page then says the mission cannot be finished.
- The engine works towards that total as a `resource` goal on the trade resource's industry (`missionGoals`, through `MissionCounts.tradeTotal`). The trades are the only thing spending the resource, so having it all at once is the same as paying trade by trade.
- Checked by hand: Crusade's "Trade Drumsticks (3)" with one trade made needs 50,500 Drumsticks. With 10 Peasants, their card at level 1 and propaganda on, that is 60 a second, an ETA of 14m 01s, which the calculator matches.
- The legacy mission view comparison allows the new calculator; legacy never had one for trades.

**Reference tab (9 November)**
- Four provisional sub-tabs (owner: a layout to revisit, not final): Overview, Airdrops, Capsules and Scripted. `?tab=` picks one.
- **Overview** (`domain/reference.ts`): 30m warp cooldown (Ages events allow 5 per 24h), time between frees, frees stack (with the Supreme Pass where it adds any). Then each airdrop type with its ads per cycle and weight, and the primary and ad cycles.
- **Airdrops** (provisional): every airdrop's reward at every rank from Alyce's formula, with the current rank highlighted. Resource and comrade airdrops give production time. `tests/legacy/reference.test.ts` matches the old `getAirdropValue` at every rank of every balance.
- **Capsules** (`domain/capsules.ts`): a Gold and Goblins style table.
  - For a chosen rank (the current one by default): cards, then every possible count of each rarity with its chance, then science, gold and points or trophies.
  - Motherland includes the capsule boost researchers at the player's levels. Also on the tab: the free capsule cycle and those researchers.
  - The model, checked in game by the owner (rank 186, boosts at level 8): card totals and science round down, boosts multiply as (1 + value), and the Supreme weight is used as is. `SupremeWeightModifier` and `WeightDivider` change nothing. No capsule holds more than one Supreme, a rule hard-coded in the game. `capsules.test.ts` holds the owner's Wood, Stone and Gift.
  - Rounding event science down instead of up (the old tracker) lowers some event science minimums by 1.
  - Chances get whole percents, with just enough decimals where one would not show; a pair shares its decimals.
- **Scripted** (provisional): scripted capsules by source (first free capsule, scripted mission rewards with their rank, rank completions) and by researcher.
- **Dropped:** balance version, the separate propaganda line, the golden airdrop, packs, keyboard shortcuts. Avatars come later.

**Round 6 (9 November)**
- **Jump to rank:**
  - Event rank 1 holds extra missions so the player has choices (Potato Export: 5, of which 3 rank you up), and rank progress counts completions.
  - `advanceLteToRank` now completes exactly as many missions as the earlier ranks need, in mission order, so the target rank starts at 0 done. Rank 1's leftovers stay active, as when missions are completed one by one.
  - Legacy completed every earlier mission, so the extras spilled into the target rank ("Rank 3, 2 of 5" after a jump).
  - The golden traces now stop at their first jump (46 of 436 had one); `tests/golden/jump.test.ts` checks every rank of every event instead.
  - The rank popover reads "All previous missions will be marked as complete." on one line (popover 336px wide).
- **Researcher cards:** 6px between name, rarity and effect. The propaganda card uses the researcher portrait's box (4:5, same size), with its art (about 8:7) drawn at its own shape instead of stretched.
- **Leaderboard:**
  - For an event that is not the current one: no Shortboard Rank column, Player Rank reads "—" with "Only available for current event", and no rank chart (nor its request).
  - The global marker reads top 100 places as ordinals ("42nd").
  - Shortboard Place reads "2.00%" over the ordinal, without "Top".
- **Rewards everywhere read "{icon} {number}x":** the leaderboard tables, the mission page ("[icon] 52x Dark Science"), the Upcoming rank details and the Reference scripted table.
  - Rank capsule rewards now show their count ("1x Grand Capsule"); the legacy comparison expects it.
- **Favicon:** the browser tab shows the current game's own icon (`<titleId>/icon.png`, from `AssetResolver.gameIcon`), and switches with the game.
- **Ages history:** the Ages schedule file starts on 4 November 2023, which is why the list goes back 3 years. Older schedules exist in `DataFiles/AGES_OLD` (from September 2020), but the owner chose no action.

**Collect Cards and Collect Science sources (21 November, built while the owner was away; owner review pending)**
- These missions show "Where cards come from" or "Where Science comes from" in place of the calculator: each source with what it gives at the player's current rank, and no time or free capsule estimate (owner, 9 November). Upgrade Cards and Spend Science keep the "no calculator" note.
- `domain/missionSources.ts`: `sourceHubKind` picks the missions (`ResearcherCardsEarnedSinceSubscription`; `ResourcesEarnedSinceSubscription` on science, scientist or darkscience). `hasCalculator` is unchanged, so the legacy comparison is too. Their capsules carry the calculator badge as well (owner, 21 November), labelled "Reward and sources" for screen readers.
- Sources, all from `capsuleRows`, so the numbers match the Capsules tab, Motherland boosts included:
  - The rank's missions still to come, apart from the one on screen, grouped by reward in mission order, with a total. Scripted capsules give their fixed contents (no boosts); science rewards count for science.
  - The next rank-up: the next rank row's reward. Rank rows describe reaching that rank (rank 1 has none, rank 2 gives `sc_r01`).
  - Free capsules by type, in capsule order, with their share of the cycle, the time between frees and the stack. Then Spec Ops (`operation`) and the Premium capsules.
  - Science only: the `SoftCurrency` airdrops from the Airdrops tab's formula, the rank's `AirDropScience` (labelled unconfirmed: the old tracker never used it), and the event's Dark Science ad (`AdWatchScience`, views per reset). Airdrop rows start at the airdrops' start rank.
  - Capsules or sources that give none of the kind are left out (Epic and Supreme hold no science).
- Mission progress uses the typed progress Game View saves, with what is left.
- **Left out, for the owner:** event milestone rewards (they are Motherland items, so they never count towards an event mission; they could count towards Motherland missions while an event runs), the first free capsule's script, Daily Directives, store capsules and card-to-science conversion.
- **For the owner to check:** the Scripted tab says "Completing Rank N" for rank rewards, but the rank rows describe reaching a rank, so it may be one rank off. Rank-up capsules are worked out at the current rank's multipliers; the game may open them at the new rank's.
- Tests: `missionSources.test.ts` (13) and `tests/e2e/sources.spec.ts` on Motherland M0041 and M0036 at rank 6.

**Round 7 (21 November)**
- **Game View:**
  - The active resource shows its own plural name beside its icon, inside the same highlighted button (not the industry's name). At 320px it shortens ("Potat…") so the amount field keeps 3rem.
  - The generator details panel (Game View, the calculator and Production) is only as wide as its figures need without wrapping, centred. The description is centred, muted and italic, like the researcher quote, and wraps inside that width.
  - The automator card popup reads "Level x / y".
- **Mission page:**
  - Upgrade Cards and Spend Science say "There is no calculator for this kind of mission."
  - "Locked until it reaches Current" is now "Upcoming".
  - A random capsule reward reads "Wood Capsule" (the name alone when it already says capsule). A scripted one lists its gold, science, trophies and researchers, each researcher with its portrait; tapping one opens the researcher popup. `describeReward` is unchanged, for the legacy comparison.
- **Researcher popup:** now a shared component (`calculator/ResearcherPopover.tsx`), used by researcher cards, mission rewards and the Reference tab.
- **Trades:** "1 Comrade per second" (singular at exactly 1) on the calculator and the Trades tab; in the calculator the number now comes before the words, and the line stays under the comrades field.
- **Reference:**
  - Scripted, by capsule: rewards are tiles (48px picture, then "3x" and the name); researcher tiles open the popup; no capsule name under the source; "First Free Capsule".
  - Scripted, by researcher: 80px portraits (the generator panel's automator size), which open the popup; "· Rank x" is centred on its label's line.
  - Capsules: the free capsule cycle has its own full-width box, with each place numbered.
  - Overview: "Airdrop cycles" (primary cycle, ad cycle, first airdrops) is its own box, apart from the airdrop types.
- Tests: `tests/e2e/mission-page.spec.ts`, plus new and updated tests in `game.spec.ts`, `calculator.spec.ts` and `reference.spec.ts`.

**Auto-buy**
- Fixed: auto-buy rounded up to the end of a 1-second or 1% step, so it read slower than plain online. It also never bought the mission's own generators, and spent them on deeper tiers.
- Kept on purpose (owner, 4 November): for some Own missions, buying the deepest generators spends the shared resource and comrades the mission's generators cost, so auto-buy is genuinely slower (5 of 121 sampled missions, 1% to 2.6x). Auto-buy reports its own strategy's time, not the faster of the two.

**Not wanted yet:** an Undo prompt after completing a mission, and collapsing older Completed ranks. The owner declined both for now.

**Engine rules:** Common speed researchers set cycle time, and other researchers multiply output. Warps use the online calculation. Nothing is bought during an offline period. Tied payouts run deepest first, because the measured effect is negligible.

## Worth knowing

- **Longer offline ETAs:** offline Own missions that cost generators can be much longer than before. Legacy ignored those costs, so its answers were too optimistic.
- **Comparison with legacy:** on sampled missions, online results are within 3% and offline resource goals within 1%. The engine has not been checked against real in-game numbers yet.
- **Legacy bugs not carried over:** the Advance To Rank off-by-one, Reset All wiping other tools' data, and game amounts read in floating point (8 November): "1.1 AA" came out as 1,100,000,000,000,000.1, so whole-number fields rejected about 1 in 40 one-decimal amounts. `fromBigNum` now reads them exactly; the legacy comparisons allow a few units in the last place.
- **Calculator defaults changed:** with propaganda on by default, new saves calculate with the boost applied.
- **Save compatibility:** old saves are copied under the new prefix and the originals are kept, for rollback. The `IconConfig` and `ListStyleActiveConfig` settings are not carried over.
- **Still open on `master`, outside this work:** the `/api/import` security issue and the unprotected admin page. The leaderboard crash and unauthenticated Discord account writes are also open, in its own repo.
- **First load is still slow.** The API payload is unchanged, because this work is front-end only.
- **Dates** follow each player's browser language and time zone. The owner declined a date-format setting.
- **Saved ETAs** stop beyond about 273,900 years from now, the latest date a browser can represent. The calculator still shows longer durations.
- **Comparison with the 2021 calculator:** its offline Newton method matches the new engine (Stone, all cards maxed, 1 T mammoths: 44 SS = 10d 17h 50m, 74 CCC = 1.06 M years) but fails to converge at 77.7 MMM. The new engine gives 75.1 T years online and 33.9 T years offline for that case.
- **Local development is one command (8 November):** the local tracker container belongs to this folder's compose project and sits on the `adcom-sites` network with `adcom-assets`, so `ASSET_SERVER=http://assets:3002` only works inside Docker. Rebuild it from this branch with `./build.sh`; `npm run dev` then sends all of `/api` to it, on the `PORT` read from the `.env` file itself (a `PORT` in the shell is ignored, because launchers set it to Vite's own port). Rerun `./build.sh` after changing `app.js` or `server/`. The rebuilt container serves the new tracker on 3001, not the legacy page. `api:local`, `dev:leaderboard`, `LEADERBOARD_BACKEND` and `TRACKER_BACKEND` are gone. The `PLAYFAB_DEVICE_ID` and `PLAYFAB_DEVICE_ID_TYPE` entries in the local `.env` are read by nothing.

## Calculation tests

The owner will supply real in-game cases; each becomes a test with its own expected values.
- **Case types:** a short online run with 1–2 tiers and nothing bought; a long offline run (an hour or more); a time warp of known length; and a deep chain of 4+ tiers.
- **Each case needs:** game, event and industry; every generator count; researcher levels (a screenshot is fine); propaganda on or off; comrades and comrades per second; elapsed time; and the amounts before and after.
- Nothing should be bought during a test, and each screenshot should show the time. Crits mean a result should land inside the calculator's range, not match exactly.

## Open questions

- Roadmap: graphs of production and comrade requirements by rank. Not in the Future Plan; plan separately.

- Should Motherland hide generators a player does not own yet? It shows 11 fields before Calculate.
- Are the researcher cards too dense on a phone?
- Should Online or Offline, Auto-buy, Limited by Comrades and Time left be saved? They reset today.
- Should a future mission be markable as complete on its own? A few survey respondents asked. Today's prompt completes everything before it instead.

## Beta deployment

The beta uses a separate VPS directory, port, domain and Compose project; production remains untouched. The owner reviews this local `public-beta` branch, fast-forwards `new-tracker` and chooses when to deploy. Nothing in the autonomous run pushes, fast-forwards or deploys.

See README for the full environment inventory and isolated Compose command. Register the exact deployment callback URI and configure all five Discord variables for live admin sign-in. Admin routes are now protected by Discord sessions/allowlist/CSRF, the asset password is still needed per update, and `/api/import` is removed. The beta domain has its own browser storage; never validate save migration against the production origin during local development.

## Running it

The local Docker containers must be reachable on localhost: tracker API on the `.env` PORT, assets on 3002. Do not rebuild or restart the owner's containers during this run. Vite stubs new server routes for browsers; direct handler units cover Express. Use `PW_PORT=5211` for Playwright and `ADCOM_ASSETS_DATA` when sibling assets are unavailable. See README for normal owner-authorized server rebuild instructions.

```bash
npm run dev
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run test:e2e
```

```bash
npm run build
```

Mission traces use committed Missions/Ranks fixtures. There is no capture command or dependency on a historical branch. Live balance rule checks require `ADCOM_ASSETS_DATA` when the sibling data folder is unavailable.

On 21 November, after public beta G, all 960 unit tests and all 346 browser tests passed (22 more skip by design at one width); typecheck and production build passed. A separately proved the history-free copy (869 units / 304 browser tests).

## Where things are

| Path | Contents |
|---|---|
| `client/src/domain/` | Game rules with no React: missions, schedule, text, assets |
| `client/src/engine/` | Production formula, goals, ranges, Web Worker |
| `client/src/storage/` | Validated v2 documents, isolated old-key migration, backups, import/export and reset |
| `client/src/state/` | Zustand store and URL navigation |
| `client/src/features/` | Screens: game, missions, mission, calculator, production, leaderboard, schedule, settings, shell |
| `server/leaderboard/` | The leaderboard proxy: rate-limited client, parsing, cached routes |
| `tests/golden/` | Mission traces captured from legacy code |
| `tests/regression/` and `tests/support/` | Independent expectations and live balance rule checks |
| `tests/e2e/` | Playwright tests at phone and desktop widths |

**Reference material outside this repo:**
- Plan history: `PLAN_HISTORY.md` in this repo (moved from `~/.claude/plans/rosy-plotting-flute.md` on 21 November)
- Production Mechanics Spec: https://claude.ai/code/artifact/09d4e364-bd15-4157-9023-d22ba02e4897
- Future Plan PDF: `~/Downloads/Mission Tracker Future Plan.pdf`
- 2022 survey: `~/Downloads/Mission Tracker Survey (Responses).xlsx`

## Survey priorities (293 responses, late 2022)

- Events matter most: 257 of 288 players check future event ranks.
- Skipping ahead was among the top requests. Advance to rank and the future-mission prompt now cover it.
- The calculator was underused because of typing effort and low awareness, and it had the weakest rating.
- Common complaints: misclicks that are hard to undo on a phone, and long Completed lists.
- Cross-device sync is wanted: 178 of 267 support optional login.
- Both themes matter: 152 use dark mode and 134 light.
