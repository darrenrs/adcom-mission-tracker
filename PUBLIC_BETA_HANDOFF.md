# Public Beta: Handoff

**Written:** 21 November 2026, from the owner's scope decision and answers that day.
**For:** the next model working on the new tracker.
**Branch:** `new-tracker` at `4f4d66b` when written (7 commits ahead of `origin/new-tracker`; the private beta still runs `df45d2a`).

The owner named what must be done before a **public beta**: the workstreams below (G was added the same day, from the owner's answers). Nothing else is in scope until they are done. Each workstream says what exists today, what to build, what is still the owner's to decide, and how to know it is done.

## Before you start

1. Read `NEW_TRACKER_PROGRESS.md` first: status, ground rules, every decision from the owner's reviews, and where things are. The plan history is in `~/.claude/plans/rosy-plotting-flute.md`, newest section at the top.
2. **Ground rules** (from the owner; the progress file has the full list):
   - Plan before code. Write each workstream's detailed plan as a new top section of the plan file and get the owner's answers to its questions before building.
   - Ask before pushing, and before fast-forwarding `new-tracker`. Never touch `master`.
   - Don't reopen React and Vite. No new modals; details go in small anchored popovers.
   - Every storage key starts with `adcom-mission-tracker:`.
   - Lists follow the balance's internal order. Every number goes through `formatAmount` (`client/src/domain/inputSteps.ts`). Rewards read "{icon} {number}x".
   - No test may depend on a previous commit's code.
   - Record each batch of owner feedback as its own dated section under "Decisions from reviews", and update the test-count line.
3. **Working setup** (learned the hard way):
   - In a git worktree, run a real `npm ci`. A `node_modules` symlink to another checkout breaks Vite's file serving: fonts are blocked, console errors appear, and browser tests fail.
   - Copy `.env` from the main checkout (it sets `PORT=3001` for the local Docker app). The Docker tracker and `adcom-assets` (port 3002) must be running.
   - Point the tests at the asset data with `ADCOM_ASSETS_DATA=/Users/darrenrs/Code/AdCom/sites/adcom-assets/data` when `../adcom-assets/data` doesn't exist beside the checkout.
   - Give Playwright its own port when another session may be running tests: `PW_PORT=5211 npx playwright test`.
   - Done means `npx tsc --noEmit`, `npx vitest run`, `npm run build` and the full `npx playwright test` all pass. `density.spec.ts:16` (rank popover) is known to be flaky; rerun it alone before calling it a failure.

## The workstreams

| | Workstream | Needs from the owner first | Depends on |
|---|---|---|---|
| A | Phase 6: test independence | Nothing | — |
| B | Admin page redesign | Password now, or Discord/Google sign-in with an admin allowlist; the fate of `/api/import` | — |
| C | RevRush integration | Whether a trimmed API response may be committed as a fixture; which premium effects to model | — |
| D | Segmented offline calculator | Nothing to start (Stiwen's calculator is at https://stiwen87.github.io/) | F, and C for RevRush windows |
| E | Documentation and help | Nothing: the owner writes all help text, so build the page with placeholders | Any time |
| F | Timing logic and saved inputs | Confirm the reading of "time left from when you submitted" | — |
| G | Calculation scenarios | The in-game values, later | Feeds D and A |

**Suggested order:** A and B can run in parallel from the start (separate sessions, separate files). Then F, then C, then D. G (the scenario list) can be drafted any time; E's page and placeholders can come at any point, and the owner fills them in.

---

## A. Phase 6: test independence

**Goal:** the test suite passes on a fresh copy of the code with no `master` branch and no legacy files. It must be done before any merge to `master`.

**Today:**
- `tests/legacy/` (10 test files and `harness.ts`) compares the new code with the legacy functions, read from `public/` on `master` through `git show` every run.
- `tests/golden/mission-traces.json` is stored, but `npm run golden` (`scripts/capture-golden.mjs`) recaptures it from `master`, and `tests/golden/missions.test.ts` tells you to run it when a balance changes. `tests/golden/jump.test.ts` checks rank jumps at every rank of every event.
- Several comparisons list deliberate differences from legacy (search `harness.ts` and the test files for "Deliberate change").

**Build** (the steps are in the progress file's Phase 6 section):
1. One last full run against legacy. Explain every difference in the progress file.
2. Replace each comparison with tests that hold their own inputs and expected values: representative and edge cases, not millions of generated ones. Keep the deliberate changes as expected values.
3. Freeze the Missions and Ranks data the traces need into the repo (as `tests/fixtures/palettes.json` already does for palettes), so an `adcom-assets` update can't fail them.
4. Add rule-based mission tests that run over the live balances, so new events are still checked without a capture step.
5. Delete `tests/legacy/`, `scripts/capture-golden.mjs` and the `golden` script in `package.json`. Update the progress file's Running it section.
6. Prove it: clone into a temporary folder, delete the `master` branch there, run the whole suite.

**Done:** step 6 passes, and the unit test count stays meaningful (say in the progress file how many comparisons became how many tests).

---

## B. Admin page redesign (data updating only)

**Goal:** a tracker-styled admin page that can only update the game data, and that isn't visible to the public. User accounts and analytics come later, but the owner expects admin rights to be tied to an account once accounts exist (Discord or Google sign-in), not to a shared password.

**Today:**
- `client/public/admin.html` and `admin.js`: Bootstrap 4 from a CDN plus the legacy `missions_base.css`, copied unchanged into `dist`. The page is public.
- It shows each title's data version and last job (`GET /api/admin/status`, read from the asset server's status), and posts title, version, password and "allow downgrade" to `POST /api/admin/data-file`, which forwards them to the asset server. Only the asset server checks the password.
- `POST /api/import` in `app.js` is the old-site save migration endpoint. It is unauthenticated, and the progress file lists it as an open security issue.

**Build:**
- A separate Vite entry (`admin.html`), so admin code isn't in the public bundle. Reuse the tracker's Tailwind tokens and fonts, and drop the Bootstrap CDN and `missions_base.css`.
- Server-side gating behind one middleware (`requireAdmin`), with a session in an httpOnly, signed, short-lived cookie. Both admin routes refuse requests without it. The page shows only sign-in until then.
- How sign-in works is the owner's choice (ask first):
  - **Recommended: Discord (or Google) sign-in now, with an allowlist of admin account ids in `.env`.** It is the account model the owner wants, kept small: no user database, no profiles, only "is this account an admin". Later accounts add a user table and move the allowlist into it, without changing `requireAdmin`. The owner has to create the OAuth application and add its id and secret to `.env`.
  - The alternative: one admin password in `.env` now, replaced when accounts arrive. Less to set up, but it is thrown away later.
- Rate-limit sign-in attempts and the update route.
- Same features as today, done well: each title's version and last update; the update form; a clear running, timed-out ("still running in the background") and failed state; refreshing the status afterwards.

**Ask the owner:** which sign-in to use (above); whether `/api/import` is still needed (if not, remove it; if so, protect it).

**Done:** without a session, the page shows only sign-in and both admin routes answer 401. With one, an update goes through. Browser tests with the sign-in and the asset server's update call stubbed. The README's `.env` table lists every new variable.

---

## C. RevRush integration

**Goal:** show RevRushes (Revolutionary Rush) and apply the effects that change the tracker's numbers.

**The API (checked 21 November):**
- `.env` has `API_URL_REVRUSH`, the endpoint up to and including `/tags`, and `API_GCLOUD_TOKEN_REVRUSH`. The full request is `GET ${API_URL_REVRUSH}/{version}/event`, with the token in a `_token` header, as the leaderboard client sends its token (`server/leaderboard/client.js`). Keep both values out of the repo, logs and error messages; the URL is an internal Hyper Hippo endpoint.
- `{version}` is the data version as the asset server reports it in `status.json` (`dataVersion`, for example `6.59`). `6.59` returned 21 events; `6.59.0` returned an empty list. So the tracker can read the version from the asset server's status and needs no setting of its own.
- The response is a list of events: `id`, `displayName`, `type` (`rev_rush`), `startTime` and `endTime` (UTC), `isActive`, `tags` (the versions it appears in) and `data`:
  - `Placement`: `Evergreen` (12 of 21) or `LTE` (9).
  - `PremiumIAP`: the store item that unlocks the premium half, such as `g75_revrush`.
  - `ModificationPairs`: each pair has an `Original` (free) side and/or a `Premium` side. Each side has a `ModificationType`, `Visuals` (`IconKey`, and a `LocalizationKey` such as `rr.gachacooldown.info`, "Capsule cooldown reduced to 2 Hours"), `Overrides`, and sometimes `EnableConditions` (`RankReached`, usually rank 6).
  - `Modal`: title and subtitle localization keys and an icon key.
- **Effect types seen, by `ModificationType`:**
  - `Experiments`: propaganda boost `EXAD6` with `rewards.0.value` 3 or 4 (×3 or ×4 instead of ×2), and `EX210` "Double Time". These change production, so they change ETAs.
  - `Variables`: `calendar_free_gacha_cooldown` (3600 or 10800 seconds), `calendar_ad_timehack_cooldown` (0.5 or 2 hours), `calendar_airdrop_frequency` (17 or 25), `AdResearcherWatches` (2 or 3).
  - `Airdrop`: overrides on one airdrop entry by `AirdropId` (10003, 10004 science, 10006 gold): `IsAd`, `MaxAdsPerInterval`, `Weight`, `RewardCalculation:D`.
- The effects are better documented than expected: every side's `LocalizationKey` has the game's own sentence in `localization.txt` (`rr.*.info`, with `<style=ACGreen>` tags to strip or style). Show those sentences rather than writing new ones.

**Today:**
- Game View shows a "RevRushes coming soon" placeholder in its boost row (`BoostRow` in `client/src/features/game/GameViewPage.tsx`), next to the propaganda boost.
- The balances know RevRushes only as an ad (`AdType: "RevRush"`) and store items (`ItemClass: "RevRush"`).
- The leaderboard proxy is the model to copy: `server/leaderboard/` (rate-limited client, parsing, cache, routes), and a stub (`LEADERBOARD_STUB=1` in `vite.config.ts` and `playwright.config.ts`) so tests never call the live API.

**Build:**
- `server/revrush/`: a client, a parser to a clean shape, a cache per version (the list changes rarely; cache for minutes, as the leaderboard's event list is), and `GET /api/revrush/:title` returning the events for the current data version. A stub for tests. No SQLite unless the owner wants history beyond what the tags already give.
- A domain module that turns events into effects over time windows, by placement (Motherland or events), side (free or premium) and rank condition. Unit tests from a fixture.
- **Apply** the effects that change numbers:
  - The propaganda multiplier (production, so calculator and Game View).
  - The free capsule cooldown (the Collect Cards and Science sources, Reference Overview).
  - Airdrop overrides (the science airdrop sources, Reference airdrops).
  - Time warp cooldown on Reference Overview.
- **Show** the rest: Game View's boost row shows the active or next RevRush, its effects in the game's words, and "Ends in". Premium effects are marked premium and apply only when the player says they bought it (a saved per-RevRush switch under the storage prefix).
- The calculator says which RevRush effects it applied, and what happens if the RevRush ends before the mission (links to D).
- Related, from Phase 5: a custom propaganda value.

**Ask the owner:** whether a trimmed API response may be committed as a test fixture under `tests/fixtures/revrush/` (it is Hyper Hippo data in a public repo; palettes already set a precedent); which premium effects to model beyond the switch.

---

## D. Segmented offline calculator

**Goal:** plan a run as several segments ("offline 8h, then buy, then offline until…") and get the state after each one and the mission's ETA. The Future Plan calls it "Stiwen's calculator but much more user friendly".

**Stiwen's calculator** (https://stiwen87.github.io/, a Blazor WebAssembly app, so its code can't be read from the page; looked at 21 November):
- One hard-coded page per event family (Motherland, Ninja/Crusade, Zombie, Potato Factory and so on), not read from the balance.
- Inputs: card levels per industry's commons, production rares, global production level, crit chance and crit bonus levels; each industry's resource and generator counts.
- Global settings: "time in hours" (one number, or several separated by semicolons, which makes segments), Online (instead of offline), "consider previous generator cost", an action list, a buy limit for the bottom generator, and "time to split".
- Per industry: Calc, "Autobuy bottom?" (buy the bottom generator after each step), "Result as input" (copy the results back into the start, to chain runs by hand), and "split" ("find optimal offline split").

**Where the tracker can do better:** every balance comes from the data, so new events work with no new page; the researcher levels, counts and trades are already entered; the result is the mission's ETA, not only end counts; segments are rows instead of a semicolon string; chaining is automatic.

**Today:**
- The engine (`client/src/engine/`) has online and offline modes. `simulate.ts` holds `offline`, `offlineEta` and `offlineRange` (whole cycles, carried progress, rolled crits). `project.ts` has `projectForward`. Calculations run in a Web Worker (`worker.ts`, `client.ts`).
- Engine rules (progress file): nothing is bought during an offline period; warps use the online calculation; tied payouts run deepest first.
- Calculator options are Online/Offline, Auto-buy and Limited by comrades, plus Time left fields for running cycles (`client/src/features/calculator/`).

**Build:**
- A segment is a mode (online or offline), a stop rule (a duration, or until a resource or generator reaches an amount) and an action at its end: buy generators up to a limit (Stiwen's "buy limit"), buy max of the bottom generator, or nothing.
- An engine function that runs the segments in order from the entered counts and returns each segment's end state and the mission's ETA, built on the existing simulation. Unit tests for each stop rule and action, and the scenarios in G.
- **Best split** (Stiwen's "split"): given a total time and one log-in, find when to log in and buy so the mission finishes soonest (or output is greatest at the end). A one-dimensional search over the split time; later, more than one log-in.
- A "Plan" section on the calculator: an inline list of segment rows that can be added and removed (no modal), with each segment's result in its row. Saved per mission under the prefix.
- RevRush windows (C) change multipliers in the middle of a segment: split segments at window edges, or record it as a known limit.

---

## E. Documentation and help

**Goal:** a Help page whose text the owner writes, and up-to-date developer docs.

**Owner's decision (21 November):** the owner writes all the help text, naturally. **Don't write player-facing help prose.** Build the page and its structure with clearly marked placeholders.

**Today:**
- A collapsible "How to use" card with four bullets on Missions (`client/src/features/missions/HowToUse.tsx`), and small HelpTips (`client/src/ui/HelpTip.tsx`) across the calculator, sources and Reference.
- `README.md` still describes the legacy monolith (`mission-tracker.js`), not the new tracker. Its `.env` table is current.

**Build:**
- A Help page (`?view=help`, or a Reference sub-tab; ask the owner where it lives) that renders Markdown files from the repo (for example `client/src/content/help/`), so the owner can write them without touching code.
- One file per topic, each holding only its heading and a placeholder such as `> Placeholder: owner to write.` Suggested topics: getting started; missions, ranks and jumping ahead; the calculator (online, offline, segments, auto-buy, limited by comrades, time left); trades; researchers; capsules and sources; airdrops; RevRushes; the leaderboard; saves, privacy and resetting; FAQ.
- Placeholders must be easy to find (one marker string) and look deliberate on the page, not broken.
- Developer docs are not player help, so write them: rewrite the README for the new tracker (stack, setup, Docker, every `.env` entry, tests, the beta deployment, where things are). Keep `NEW_TRACKER_PROGRESS.md` as the handoff log.

---

## F. Timing logic and saved inputs

**Goal:** every timestamp the tracker keeps is documented and behaves predictably, and the calculator simply remembers what was typed.

**Owner's decision (21 November):** a separate Import Counts button is silly. The calculator should remember the last values typed, with no button, and should keep track of how much time is left from when the player submitted.

**Today:**
- **Counts already persist as typed:** each resource group in `form.Counts` and the comrades keep their values and a `TimeStamp` of the last edit (`applyCount`, `countsTimeStamp` in `client/src/features/calculator/fields.ts`), and the calculator and Game View read them back.
- **Import Counts** is hidden (`SHOW_IMPORT = false` in `MissionCalculator.tsx`). `importCounts` projects saved counts forward with `projectForward` and `projectComrades`.
- **Not saved:** the Time left fields (time left on running cycles), the calculator options (Online/Offline, Auto-buy, Limited by comrades), and the last result on the calculator itself.
- **Completion times:** `completionTimes[missionId]` is set to now when a mission is completed and removed when it is undone. Completing everything before a mission, or jumping ahead, gives them all the same time (`client/src/state/store.ts`).
- **ETAs:** a calculation saves the finish time (`saveEta`, under a key from `etaKey`), and mission rows count down to it ("ETA: …", `MissionRow.tsx`, `getMissionEtaString`). Saved ETAs stop at about 273,900 years.

**Build:**
1. Remove Import Counts: the hidden button, `importCounts` and its note. Keep `projectForward` if D or anything else uses it.
2. "Time left from when you submitted", as read here (confirm with the owner):
   - The calculator's result is kept per mission as the finish time, so reopening the mission shows "Finishes at 3:40 PM, in 2h 10m", counting down, instead of a blank result or the old duration. It says when it was calculated, and that the inputs have changed since if they have.
   - The Time left fields are saved as end times when typed, so they keep counting down when the page is reopened, and clear themselves once passed.
3. Write `docs/timing.md` (or a progress-file section): every stored time, what sets it, what reads it, its key, and its time zone handling. Agree the rules with the owner before changing them:
   - What happens to a saved ETA when the inputs change, when it passes, when the mission is completed, and when it falls after the event ends.
   - Whether bulk completions record a time, and which one.
4. Ask whether the calculator options should be saved too (an open question already on file).

---

## G. Calculation scenarios

**Goal:** a list of scenarios that covers every kind of calculation, so the owner can later fill in real in-game values and each one becomes a test. The owner defers the specific values.

**Build:** `tests/scenarios/README.md` (or a progress-file section) with one entry per scenario. Each entry has the game and balance, the mission, the setup to record in game (generator counts, researcher levels, propaganda, comrades and comrades per second, trades, time), what to measure, and an empty slot for the in-game result. Draft at least:
- Online, short: one or two tiers, nothing bought, a few minutes.
- Offline, long: an hour or more, several tiers.
- A 30-minute time warp, and a longer warp.
- A deep chain of four or more tiers.
- An Own mission limited by comrades, and one with auto-buy.
- A Collect resource mission, a trade mission, and an Unlock mission.
- Motherland and an event, each.
- Crits, where the result should land inside the calculator's range.
- A RevRush propaganda ×3 or ×4 window (C).
- A segmented run: offline, buy, offline (D), and a best-split case.

Once values arrive, each filled entry becomes a unit test with its own inputs and expected result (this also serves Phase 6). Nothing should be bought during a measured run unless the scenario says so, and each screenshot should show the time.

---

## Out of scope for the public beta

User accounts and analytics (later; B shouldn't block them), and the rest of Phase 5 (Store section, airdrops in the result, event card icons, full-page avatars, Spend by capsules and airdrops). Avatars on the Reference tab, production and comrade graphs, and the save redesign. Removing the legacy `public/` files waits until everything has moved over.

## Open questions already on file

These sit with the owner. Don't block on them unless your workstream touches them:
- Whether the Scripted tab's "Completing Rank N" is one rank off, since rank rows describe reaching a rank.
- Whether to keep or drop the rank's `AirDropScience` on the Collect Science source list.
- Whether rank-up capsules use the current rank's multipliers or the new rank's.
- Whether Motherland Collect missions should count the live event's rank rewards.
- Whether Motherland should hide generators the player doesn't own yet; whether calculator options should be saved; whether a future mission can be marked complete on its own.
- Pushing to the beta.

## Reporting back

Commit on your own branch with clear messages, ending with the attribution line from your session. Add your section to `NEW_TRACKER_PROGRESS.md` and update its test-count line. Tell the owner what was built, the judgement calls, and what is left. Don't push, and ask before fast-forwarding `new-tracker`.
