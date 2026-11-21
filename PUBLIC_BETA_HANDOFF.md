# Public Beta: Handoff

**Written:** 21 November 2026, from the owner's scope decision that day.
**For:** the next model working on the new tracker.
**Branch:** `new-tracker` at `4f4d66b` when written (7 commits ahead of `origin/new-tracker`; the private beta still runs `df45d2a`).

The owner named what must be done before a **public beta**: the six workstreams below. Nothing else is in scope until they are done. Each workstream says what exists today, what to build, what is still the owner's to decide, and how to know it is done.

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

## The six workstreams

| | Workstream | Needs from the owner first | Depends on |
|---|---|---|---|
| A | Phase 6: test independence | Nothing | — |
| B | Admin page redesign | How the page is gated; the fate of `/api/import` | — |
| C | RevRush integration | Sample JSON, API details, which effects matter | — |
| D | Segmented offline calculator | Stiwen87's calculator (link or description); real in-game cases | F, and C for RevRush windows |
| E | Documentation and help | Who writes the player text; topics | Best done last |
| F | Timing logic and Import Counts | What "practical" Import Counts means | — |

**Suggested order:** A and B can run in parallel from the start (separate sessions, separate files). Then F, then C once the owner has added the sample data, then D, with E written alongside and finished last.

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

**Goal:** a tracker-styled admin page that can only update the game data, and that isn't visible to the public. User accounts and analytics come much later; don't build them, but don't block them either.

**Today:**
- `client/public/admin.html` and `admin.js`: Bootstrap 4 from a CDN plus the legacy `missions_base.css`, copied unchanged into `dist`. The page is public.
- It shows each title's data version and last job (`GET /api/admin/status`, read from the asset server's status), and posts title, version, password and "allow downgrade" to `POST /api/admin/data-file`, which forwards them to the asset server. Only the asset server checks the password.
- `POST /api/import` in `app.js` is the old-site save migration endpoint. It is unauthenticated, and the progress file lists it as an open security issue.

**Build (to confirm with the owner):**
- A separate Vite entry (`admin.html`), so admin code isn't in the public bundle. Reuse the tracker's Tailwind tokens and fonts, and drop the Bootstrap CDN and `missions_base.css`.
- Server-side gating: a sign-in form, a session in an httpOnly, signed, short-lived cookie, and both admin routes refusing requests without it. Keep the check in one middleware so accounts can replace it later. Rate-limit sign-in attempts.
- Same features as today, done well: each title's version and last update; the update form; a clear running, timed-out ("still running in the background") and failed state; refreshing the status afterwards.

**Ask the owner:**
- Gate the page with its own admin password (a new `.env` entry), or check the asset server's password?
- Is `/api/import` still needed? If not, remove it; if so, it needs protecting.

**Done:** without a session, the page shows only sign-in and both admin routes answer 401. With one, an update goes through. Browser tests with the asset server's update call stubbed. The README's `.env` table lists any new variable.

---

## C. RevRush integration

**Goal:** show RevRushes (Revolutionary Rush) and apply their effects to the multipliers the calculator and Game View use.

**Today:**
- Game View shows a "RevRushes coming soon" placeholder in its boost row (`BoostRow` in `client/src/features/game/GameViewPage.tsx`), next to the propaganda boost.
- The balances know RevRushes only as an ad (`Ads`, `AdType: "RevRush"`, Motherland `AD100`) and store items (`Store`, `ItemClass: "RevRush"`, such as `t01_revrush` for real money and `g300_revrush` for 300 gold). Localization has `rr.modal.subtitle` ("Revolutionary Rush") and `rev.rush.timer.title` ("Ends In:"). The schedule and effects are not in the asset data.
- The Future Plan says the schedule comes from Hyper Hippo's Kestrel API, a second Google Cloud API, and suggested keeping it in SQLite with the tracker API serving cleaned-up JSON. Effects "such as propaganda boost will be modified during the time window".
- The leaderboard proxy is the model to copy: `server/leaderboard/` (rate-limited client, parsing, cache, routes), `.env` settings, and a stub (`LEADERBOARD_STUB=1` in `vite.config.ts` and `playwright.config.ts`) so tests never call the live API.

**Owner to provide** (blocking):
- A sample JSON response, scrubbed of any player data, to commit under `tests/fixtures/revrush/`. **Never commit the token**: it goes in `.env` under a new variable, documented in the README's `.env` table.
- The endpoint, how it authenticates, and how often it changes.
- What each effect does, as far as is known. The effects are not well documented, so record each one as confirmed or assumed.

**Build (to plan once the sample exists):**
- `server/revrush/` with a client, parser, cache and `GET /api/revrush/...` route, plus a stub for tests. Start with an in-memory cache like the leaderboard's; only add SQLite if the owner wants history kept.
- A domain module that turns a RevRush into multipliers over a time window, with unit tests built from the fixture.
- Game View: the active or next RevRush in place of the placeholder (name, effects, "Ends in"). The calculator applies active effects, and says so in the result.
- Probably related, from Phase 5: a custom propaganda value, since some RevRushes are premium-only.

**Ask the owner:** which effects to apply versus only show; whether they apply in Motherland, events or both; what to do when a RevRush ends before the mission does (this links to D).

---

## D. Segmented offline calculator

**Goal:** plan a run as several segments ("offline 8h, then buy to these thresholds, then offline until…") and get the state after each one and the mission's ETA. The Future Plan calls it "Stiwen's calculator but much more user friendly": enter a threshold for generators, and split offline time into segments.

**Today:**
- The engine (`client/src/engine/`) has online and offline modes. `simulate.ts` holds `offline`, `offlineEta` and `offlineRange` (whole cycles, carried progress, rolled crits). `project.ts` has `projectForward`. Calculations run in a Web Worker (`worker.ts`, `client.ts`).
- Engine rules (progress file): nothing is bought during an offline period; warps use the online calculation; tied payouts run deepest first.
- Calculator options are Online/Offline, Auto-buy and Limited by comrades, plus Time left fields for running cycles (`client/src/features/calculator/`). None of them are saved.
- The owner's real in-game calculation cases are still outstanding (progress file, "Calculation tests").

**Owner to provide:** Stiwen87's calculator (a link or a description of its inputs and outputs) and what to improve on it. Real in-game cases to test against, especially a long offline run.

**Build (to plan with the owner):**
- A segment is a mode (online or offline), a stop rule (a duration, or until a resource or generator reaches an amount) and an action at its end (buy generators up to set thresholds, buy max, or nothing).
- An engine function that runs the segments in order from the entered counts and returns each segment's end state and the mission's ETA, built on the existing simulation. Unit tests for each stop rule and action, and against the owner's cases.
- A "Plan" section on the calculator: an inline list of segment rows that can be added and removed (no modal), with each segment's result shown in its row. Saved per mission under the prefix.
- RevRush windows (C) change multipliers in the middle of a segment, so either split segments at window edges or record that as a known limit.

---

## E. Documentation and help

**Goal:** player-facing help that reflects today's tracker and community knowledge, plus up-to-date developer docs.

**Today:**
- A collapsible "How to use" card with four bullets on Missions (`client/src/features/missions/HowToUse.tsx`), and small HelpTips (`client/src/ui/HelpTip.tsx`) across the calculator, sources and Reference.
- The removed help text is waiting for the owner to restore by hand, and Phase 4 says "Help waits for the owner's own text".
- `README.md` still describes the legacy monolith (`mission-tracker.js`), not the new tracker. Its `.env` table is current.

**Build (to confirm with the owner):**
- A Help page (`?view=help`, or a Reference sub-tab) with content in Markdown files in the repo (for example `client/src/content/help/`), so the owner can edit it without touching code.
- Topics: getting started; missions, ranks and jumping ahead; the calculator (online, offline, segments, auto-buy, limited by comrades, time left); trades; researchers; capsules and sources; airdrops; the leaderboard; saves, privacy and resetting; FAQ.
- Rewrite the README for the new tracker: stack, setup, Docker, every `.env` entry, tests, the beta deployment, where things are. Keep `NEW_TRACKER_PROGRESS.md` as the handoff log.

**Ask the owner:** who writes the player text (a model drafting for the owner to edit, or the owner writing it); which community sources to draw on; where Help lives in the navigation.

---

## F. Timing logic and Import Counts

**Goal:** every timestamp the tracker keeps is documented and behaves predictably, and Import Counts is useful enough to turn back on.

**Today:**
- **Completion times:** `completionTimes[missionId]` is set to now when a mission is completed and removed when it is undone. Completing everything before a mission, or jumping ahead, gives them all the same time (`client/src/state/store.ts`). The key is `CompletionTimes`, per mode and event.
- **ETAs:** a calculation saves the finish time (`saveEta`, under a key from `etaKey` that depends on the board), and mission rows show "ETA: …" (`MissionRow.tsx`, `getMissionEtaString`). Saved ETAs stop at about 273,900 years, the latest date a browser can show.
- **Counts:** each resource group in `form.Counts` and the comrades keep a `TimeStamp` of their last edit (`applyCount`, `countsTimeStamp` in `client/src/features/calculator/fields.ts`).
- **Import Counts** exists but is hidden (`SHOW_IMPORT = false` in `MissionCalculator.tsx`). `importCounts` projects the saved counts forward to now with `projectForward` and `projectComrades`, which assumes online production with nothing bought.

**Build:**
1. Write `docs/timing.md` (or a progress-file section): every stored time, what sets it, what reads it, its key, and its time zone handling. Write it before changing behaviour, and agree the rules below with the owner.
2. Rules to decide, then implement and test:
   - What happens to a saved ETA when the counts or researchers change afterwards, when it passes, when the mission is completed, and when it falls after the event ends.
   - Whether bulk completions (jump to rank, "complete everything before") record a time, and which one.
   - How Game View and the calculator say when the counts were last entered ("entered 3h ago").
3. Import Counts: bring it back with behaviour the owner agrees, for example showing when the counts were entered and choosing between "as entered" and "moved forward to now, online, nothing bought", with offline as an option once D exists.

**Ask the owner:** what "practical Import Counts behaviour" means in play; whether ETAs should go stale or be cleared when inputs change.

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
