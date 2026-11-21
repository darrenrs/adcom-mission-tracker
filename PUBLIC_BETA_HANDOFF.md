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
| B | Admin page redesign | The Discord application's id and secret in `.env` | — |
| C | RevRush integration | Which premium effects to model (fixtures are allowed, without URLs or tokens) | — |
| D | Custom Objective, and the Planner | Nothing to start | F, H, and C for RevRush windows |
| E | Documentation and help | Nothing: the owner writes all help text, so build the page with placeholders | Any time |
| F | Timing logic and saved inputs | Nothing to start (the simplest automatic recalculation is agreed) | H |
| G | Calculation scenarios | The in-game values, later | Feeds D and A |
| H | Save system rebuild | Nothing to start | Before F and D save anything new |

**Suggested order:** A and B can run in parallel from the start (separate sessions, separate files). Then H, then F, then C, then D. G (the scenario list) can be drafted any time; E's page and placeholders can come at any point, and the owner fills them in.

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
- **Discord sign-in (owner, 21 November)**, with an allowlist of admin Discord user ids in `.env`. It is the account model the owner wants for later, kept small: no user database and no profiles, only "is this account an admin". When accounts arrive, a user table replaces the allowlist without changing `requireAdmin`.
  - The owner creates the Discord application and adds its client id and secret to `.env`, with a redirect URL for the local app, the beta and production. New entries (names to settle in the plan): the client id, the secret, the admin id list, and a session-signing secret. None of them is ever committed or logged.
  - Use the OAuth authorization-code flow with a `state` check; ask only for the `identify` scope.
- Rate-limit sign-in attempts and the update route.
- Same features as today, done well: each title's version and last update; the update form; a clear running, timed-out ("still running in the background") and failed state; refreshing the status afterwards.

**`/api/import` is deprecated (owner, 21 November):** the tracker has been on idlegametools.com for a year, so the old-site move it served is over. Remove the route along with the save migration in H (it writes old-format keys, which H leaves no trace of), and note it in the progress file. That also closes its open security issue.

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

**Fixture (owner, 21 November):** a trimmed API response may be committed under `tests/fixtures/revrush/`, as long as no real URLs or tokens are in it or anywhere else in the repo. Strip anything URL-like from the response before committing, and add a test that fails if a fixture contains `http` or the token variable's value.

**Ask the owner:** which premium effects to model beyond the "bought it" switch.

---

## D. Custom Objective, and the Planner

**Goal:** add the two calculations players have asked for beyond today's mission ETA (time to reach any amount, and planning several log-ins), without confusing the players who only want the ETA.

**Owner's direction (21 November):** be extremely careful. Stiwen-style scenarios matter to about 10% of tracker users, and players have said even the simpler calculator confused them. Keep three tiers clearly separate:

| Tier | What it answers | Who | Where (proposal, for the owner to approve) |
|---|---|---|---|
| Basic | When will this mission finish? | Everyone | The mission page calculator, as today. Nothing new appears there by default. |
| Intermediate | How long until I have N of a resource or a generator? | Some players | **Production → Custom Objective** (owner, 21 November): a blank calculator not tied to a mission, where the player picks the objective. Any resource, comrades included, or any generator count; **not** dark science or gold. It behaves as a mission temporarily, so everything the mission calculator does works there too. |
| Advanced | What if I log in at set times and buy in between? What is the best split? | About 10% | **In the Options of every calculator** (mission calculators and Custom Objective), labelled "For power users", collapsed by default (owner, 21 November). |

The tiers share the engine and the entered counts and researcher levels, so nothing has to be typed twice, but each has its own screen and words. The basic calculator must look and behave exactly as before unless the player opens Custom Objective or the power-user section.

### What Stiwen's calculator does

From its public source (`github.com/stiwen87/OfflineCalcSource`, March 2024) and tests on the live site (https://stiwen87.github.io/, 21 November 2026). The live site is newer than the source, so the parts marked "observed" were worked out by testing, not read.

- **Pages:** one hand-written page per event family. Generator costs, base outputs and card powers are typed into each page's code, not read from game data.
- **Card levels:** typed as digit strings. "1st industry commons: 666655" means the industry's six common researchers are at levels 6, 6, 6, 6, 5, 5; "prod rares: 430" works the same way for rares. A `0` means the card isn't owned, and that generator then produces nothing. The number of digits also decides how deep the industry goes (see the action list). Global production, crit chance and crit bonus are drop-downs where an event has them.
- **Output per generator:** base output × common power × multiplier^level × rare power × global production × expected crit gain.
- **Offline maths (read):** each segment runs top-down. The deepest owned generator is held constant. Each generator above it gains (the generator below's *end* count) × hours × 3600 × its output, and the resource gains the same from the first generator. Because each tier uses the next tier's end count, a one-shot offline gives roughly k! times what a real online run gives for a chain of k tiers. Observed: three tiers for 1 hour gave 26.69 CC offline and 4.45 CC with Online checked, about 6× (= 3!). This matches the game's offline rule; the tracker's engine already computes offline deepest tier first (`offline` in `client/src/engine/simulate.ts`).
- **Time in hours:** one number, or several separated by semicolons. Each number is a separate offline segment run on the previous one's result. Observed: without buying, splitting is worse (one 1h offline gave 26.69 CC, two 30m gave 13.35 CC), because the one-shot rule rewards long offlines.
- **Online?** (observed): runs the same times as online growth instead of the offline rule.
- **Autobuy bottom?** At the end of each segment, spend the resource on the deepest generator the card string covers (it is at the bottom of the input list, hence "bottom"). Read: the number bought is resource ÷ that generator's resource cost, capped by the buy limit. **The resource is not subtracted** after buying, and no comrades or lower generators are spent. Observed: with three tiers and buying, one 1h offline gave 26.69 CC, two 30m gave 11.13 FF, and four 15m gave 30.25 KK, so more log-ins compound without limit.
- **Action list:** an internal string the page fills in itself on Calc, one letter per tier from the resource up: `r` resource, `n` normal tier, `l` the tier fed by the constant deepest one, `b` buy the deepest, `s` skip. For example `rnlb` means "resource, tier 1, tier 2, buy tier 3". It is shown as a text field but is rebuilt on every Calc.
- **Buy limit for bottom generator:** the most of the deepest generator bought per segment; `-1` means no limit. Read: Calc sets it to `-1` when Autobuy is ticked and `0` when not, so a typed value is overwritten.
- **prevGenCost** ("Consider prev gen cost", observed): no visible effect in any case tried. Presumably it counts the lower generator a purchase costs, but that is unconfirmed.
- **Time to split and split** (observed): rewrites "time in hours" as many equal segments covering the "time to split" hours: 249 segments for 8h and 24h, 100 for 1h. With buying compounding without limit, more segments always look better, so it seems to stop at a cap. After a 249-segment split the results go past the page's largest suffix (AAA) and are shown without one, so they can't be read.
- **Result as input:** copies the results back into the starting counts, to chain runs by hand.

**Lessons for the tracker:**
- Use the game data for every event, the researcher levels already entered, and the real costs (resource, comrades and lower generators), and subtract what is spent. Without that, splits compound without limit and the "best split" is meaningless.
- Never ask for card levels as digit strings, or show an action list.
- "Best split" only makes sense with real costs and a realistic minimum time between log-ins, so it belongs in the advanced Planner and needs the owner's in-game check (G).

### Today
- The engine (`client/src/engine/`) has online and offline modes. `simulate.ts` holds `offline`, `offlineEta` and `offlineRange` (whole cycles, carried progress, rolled crits). `project.ts` has `projectForward`. Calculations run in a Web Worker (`worker.ts`, `client.ts`).
- Engine rules (progress file): nothing is bought during an offline period; warps use the online calculation; tied payouts run deepest first.
- The engine's goals (`engine/goals.ts`) already include earned, resource, comrades and tier amounts, so "time to a target" is mostly a new way to set a goal, not new maths.

### Build
1. **Intermediate, Custom Objective (Production):** a blank calculator with an objective picker: a resource (any industry's, comrades included, never dark science or gold) or a generator count, and an amount. Build it as a temporary mission (an Own or Collect condition made up from the picker), so it goes through the same calculator, options, Planner and result wording, with the same saved counts. Unit tests for each objective kind; a browser test that the mission calculator looks the same as before.
2. **Advanced, the Planner:**
   - A segment is a mode (online or offline), a stop rule (a duration, or until an amount is reached) and an action at its end: buy up to a set count of a chosen generator, buy max of the deepest, or nothing. Purchases pay the real costs.
   - An engine function that runs the segments in order and returns each segment's end state, plus the time to the chosen target or mission.
   - Best split: given a total time and a number of log-ins, find the log-in times that finish soonest. Show the plan it found, not just a number.
   - **The minimum gap between log-ins is 30 minutes** (owner, 21 November): the game gives a comrade bonus when the player has been away at least that long. Check whether the bonus is in the balance data (`WelcomeBackAdWatchData` is a candidate) and model it on offline segments of 30 minutes or more if it is; otherwise record it as a known limit.
   - It sits in the calculator's Options as a collapsed "For power users" section. Opening it shows the step rows below the options, inline (no modal), each with its result. Calculate still gives the plain ETA when the section is closed. Saved in the new save format (H).
   - It appears in every calculator, Custom Objective included; it works the same there because Custom Objective is a temporary mission.
   - RevRush windows (C) change multipliers in the middle of a segment: split segments at window edges, or record it as a known limit.
3. Explain each tier in one short line where it opens, and give the owner a Help placeholder for each (E).

**Settled (owner, 21 November):** the Planner is in every calculator; best split uses a 30-minute minimum gap; generator counts are Custom Objective targets.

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

**Owner's decisions (21 November):**
- A separate Import Counts button is silly. The calculator remembers the last values typed, with no button, and keeps track of how much time is left from when the player submitted.
- Changed inputs take effect only through a new calculation; there is no projecting old values forward.
- Calculator options (Online/Offline, Auto-buy, Limited by comrades) are saved.
- Automatic recalculation: the simplest version (step 5 below).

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
4. Save the calculator options (in the new format, H).
5. **Automatic recalculation: the simplest version (agreed 21 November).** The owner asked for whatever is simplest, so it doesn't spiral:
   - Only the calculator on screen recalculates by itself, shortly after typing stops (debounced, in the Web Worker). The Calculate button stays.
   - A mission's saved ETA changes only when its own calculator runs. Nothing recalculates other missions in the background.
   - The mission list shows each saved ETA as it is, counting down to its finish time. No "out of date" marks, no background work.
   - Completing a mission drops its ETA, as today.
   - Measure the worst case first (a deep event chain, offline, a long ETA). If it isn't fast enough to run while typing, fall back to the Calculate button alone and say so in the progress file.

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
- Time to a resource amount and to a generator count (D, intermediate).
- A segmented run: offline, buy, offline (D, advanced), and a best-split case.

Once values arrive, each filled entry becomes a unit test with its own inputs and expected result (this also serves Phase 6). Nothing should be bought during a measured run unless the scenario says so, and each screenshot should show the time.

---

## H. Save system rebuild (local only)

**Goal:** replace today's scattered keys with a few versioned, validated objects, ready for accounts and cloud saves later. Cloud saving is not part of this.

**Owner's decision (21 November):** a full rebuild of the localStorage objects, not "50 objects per page with inconsistent formats". No cloud save yet.

**Today** (`client/src/storage/storage.ts`, `client/src/state/store.ts`):
- Everything is under the `adcom-mission-tracker:` prefix, but there are many small keys:
  - Per game and per scope (Motherland, or each event, keyed by its end time): `Completed` (comma list), `CompletionTimes`, `FormValues`, `MissionProgress` (JSON), `ActiveIndustry` (plain string), and `MissionEtas`. In Motherland that is `MissionEtas-<rank>`, a new key for every rank.
  - Per game: `abTestGroups` (a `||` list), `main-CompletedVisible`, `CurrentMode`, `main-CurrentRank`.
  - Global: `StyleConfig`, `HowToUseVisible`, `PlayerId`, `activeTitle`.
- Every event played adds five or six keys that are never cleaned up.
- Old unprefixed keys are copied on first load and left in place for rollback (`migrateLegacyKeys`). Reset All removes all tracker keys and nothing else.
- The Future Plan's concern: one big key risks losing everything if it is corrupted.

**Proposal (for the owner to approve before building):**
- A handful of keys, each a JSON document with a `schemaVersion` and an `updatedAt`:
  - `adcom-mission-tracker:v2:settings`: theme, help card, PlayerId, last game, list visibility.
  - `adcom-mission-tracker:v2:<game>`: **one document per game holding Motherland and every event together** (owner, 21 November). Motherland's state (rank, completions and times, counts, researcher levels, trades, mission progress, ETAs, calculator options, plans) and each event's, keyed by event, each with the same shape.
- **Safety against corruption:** validate every document on read, with a schema. After a successful write, keep the previous good copy under `…:backup`. A document that fails validation falls back to its backup, and the player is told.
- **Export and Import are offered** (owner, 21 November): Settings gets "Export save" (downloads a JSON file of every document) and "Import save" (validates the file, shows what it holds, and replaces the current saves only after the player confirms). It also helps support and future account migration.
- **Ended events are kept indefinitely** (owner, 21 November). When a game's document grows past **1,048,576 bytes** (1 MiB, measured as UTF-8 JSON), drop the oldest ended event, and repeat until it fits. Never drop Motherland or a running event. Tell the player when an event is dropped.
- **Size check:** with a backup copy, two games can reach about 4 MiB, close to a browser's typical 5 MB per site. Measure it, and if the backup risks the quota, keep a smaller backup or none for the largest documents; record the choice.
- **Migration (owner, 21 November): carry the data over and leave zero old keys.** On first load, an internal one-time process reads today's keys and the legacy unprefixed ones they came from, builds the v2 documents, writes them, reads them back and validates them, and only then deletes **every** old key. No rollback copies. Only the data survives.
  - If anything fails before the read-back passes, delete nothing, keep using the old keys this session, and try again on the next load. Never leave a half-migrated state.
  - Afterwards, remove the old-key code: `migrateLegacyKeys`, the legacy key patterns in `storage.ts`, and the old-key handling in Reset All, keeping only what the migration itself needs.
  - **Timing on the live domain:** the legacy tracker on `master` uses the unprefixed keys on idlegametools.com. Deleting them there is right once the new tracker replaces it, but not while players can still open the old one on the same site. The beta runs on its own domain, so it can migrate freely. Ask the owner before the migration first runs on idlegametools.com.
  - Test it with real saves (the owner's) and fixtures built from every key kind above, including a failure part-way through.
- **Later accounts:** one document per game maps to one server record per player and game, with `updatedAt` for conflict handling. Nothing server-side now.
- All reads and writes go through one module; nothing else touches localStorage. Storage that throws (private windows, a full quota) keeps working for the session, as today.

**Settled (owner, 21 November):** one document per game, Motherland and events together; ended events kept until the 1 MiB trim; Export and Import offered; the migration leaves zero old keys.

---

## Out of scope for the public beta

User accounts, cloud saves and analytics (later; B and H shouldn't block them), and the rest of Phase 5 (Store section, airdrops in the result, event card icons, full-page avatars, Spend by capsules and airdrops). Avatars on the Reference tab, and production and comrade graphs. Removing the legacy `public/` files waits until everything has moved over.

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
