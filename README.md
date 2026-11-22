# AdVenture Communist / AdVenture Ages Mission Tracker

Mission tracking, production estimates, event schedules, balance reference and leaderboards for the two Hyper Hippo games. The current rebuild uses React 19, Vite 8, TypeScript 7, Tailwind 4, Radix UI, Zustand and dedicated calculation Workers. Express 5 serves the built frontend and asset/admin/leaderboard/RevRush routes. The main tracker and private `admin.html` page are separate Vite entries.

The public tracker is hosted at [Idle Game Tools](https://idlegametools.com/adcom-mission-tracker/). GitHub Pages is no longer supported. Game data/images are copyrighted assets and are not supplied here; run with the separate [adcom-assets repository](https://github.com/darrenrs/adcom-assets).

## Local setup

Use Node 22.23.x (the Docker image pins 22.23.4), or Node 24.15+ to satisfy the installed test dependency engines. Install dependencies from the lockfile:

```sh
npm ci
```

Create a private, ignored `.env` using the variable tables below. The local tracker API container must be reachable at `localhost` on the file's `PORT`, and the asset container at `localhost:3002`. Vite deliberately reads `PORT` from `.env`, ignoring a shell `PORT`, to avoid proxying back into itself. It proxies `/api` and `/js/runtime-config.js` to that API. Browser image URLs come from `ASSET_PUBLIC_BASE`.

```sh
npm run dev
```

Vite serves the frontend at `http://localhost:5173` with hot reload. Its default routes use the running API: source edits in `server/` or `app.js` need a separately updated API process to appear in ordinary development. Direct handler tests and the Vite test stubs verify new server behavior without changing an owner's running Docker containers.

Live balance rule tests use `../adcom-assets/data` when present. Otherwise set the data location explicitly:

```sh
export ADCOM_ASSETS_DATA=/Users/darrenrs/Code/AdCom/sites/adcom-assets/data
```

The asset tree must contain both title directories, manifests, schedules and balance JSON. Unit fixture tests need no historical Git branches. Browser tests still require the local tracker/asset services; a blocked localhost connection is a setup failure, not a reason to skip those tests.

## Environment

Never commit `.env`, tokens, passwords or private upstream URLs. Runtime config exposes title IDs and browser asset paths only. API secrets remain server-side. Variable names below are the complete settings inventory; optional settings need not be added to `.env`.

| Variable | Default / requirement | Purpose |
|---|---|---|
| `PORT` | `3000`; choose the deployment port | Express port; Compose binds that port on localhost. |
| `TRUST_PROXY` | `loopback, linklocal, uniquelocal` | Which reverse proxies Express trusts for the visitor's address (admin sign-in limits are per visitor). The default suits a proxy on the same host. Behind Cloudflare as well, list Cloudflare's ranges too, or every visitor from one Cloudflare location shares a limit. Never `true` on a port the internet can reach directly. |
| `ASSET_SERVER` | Required | Private asset-service base, reachable from the backend. In Compose the normal internal value is `http://assets:3002`. |
| `ASSET_PUBLIC_BASE` | Required for browser assets | Public `/assets` root; local example `http://localhost:3002/assets`. |
| `PLAYFAB_TITLE_ID_ADCOM` | Required, `6bf5` | AdVenture Communist title ID. |
| `PLAYFAB_TITLE_ID_AGES` | Required, `dc4bb` | AdVenture Ages title ID. |
| `COMMIT_HASH` | Set by build/deployment | Identifier exposed by `/api/build`; not a credential. |
| `API_URL_LEADERBOARD` | Optional with token | Private leaderboard upstream base. Missing configuration makes the feature unavailable. |
| `API_GCLOUD_TOKEN` | With leaderboard URL | Leaderboard `_token` header, server only. |
| `API_APPLICATION_ID` | `adcom` | Leaderboard API project. |
| `LEADERBOARD_PLAYER_TOP_COUNT` | `25` | Entries requested per player call. |
| `LEADERBOARD_BOARD_TIMEOUT_MS` | `30000` | Full-board request timeout. |
| `API_URL_REVRUSH` | Optional with its own token | Private RevRush base through `/tags`; the server appends the exact asset `dataVersion` and `/event`. |
| `API_GCLOUD_TOKEN_REVRUSH` | With RevRush URL | RevRush-specific `_token` header; never substitute the leaderboard token. |
| `DISCORD_CLIENT_ID` | Required for live admin login | Discord application ID. |
| `DISCORD_CLIENT_SECRET` | Required for live admin login | Server-only OAuth client secret. |
| `DISCORD_REDIRECT_URI` | Required for live admin login | Exact registered callback URI, including any deployment mount path and `/api/admin/auth/callback`. |
| `ADMIN_DISCORD_IDS` | Required for live admin login | Comma-separated Discord user ID allowlist. |
| `ADMIN_SESSION_SECRET` | At least 32 random characters | Server-only signing secret for admin cookies. |
| `PLAYFAB_DEVICE_ID`, `PLAYFAB_DEVICE_ID_TYPE` | Unused | Legacy entries may remain in existing environments; the rebuild does not read them. Player lookup IDs are entered locally in the tracker. |

The shared bounded upstream transport also reads these optional settings. RevRush uses a dedicated fixed concurrency of one and two request starts per second, plus the timeout/retry settings below.

| Variable | Default | Purpose |
|---|---|---|
| `ADCOM_API_MAX_CONCURRENCY` | `4` | Leaderboard upstream requests in flight. |
| `ADCOM_API_REQUESTS_PER_SECOND` | `8` | Leaderboard request starts per second. |
| `ADCOM_API_TIMEOUT_MS` | `10000` | Per-attempt timeout except the full-board override. |
| `ADCOM_API_MAX_RETRIES` | `2` | Retries for 429, 502, 503, 504 and network failures. |
| `ADCOM_API_FALLBACK_RETRY_MS` | `2000` | Retry wait when no usable Retry-After is supplied. |
| `ADCOM_API_RETRY_JITTER_MS` | `250` | Additional randomized retry delay. |

Development/test process settings:

| Variable | Purpose |
|---|---|
| `PW_PORT` | Playwright's Vite port, default 5199; use **5211** for this public-beta run. |
| `ADCOM_ASSETS_DATA` | Asset-data directory for the live unit checks. The default is `../adcom-assets/data` beside the checkout, so from a worktree or any other folder set it, or three live-balance tests fail by design. |
| `LEADERBOARD_STUB` | `1` enables the Vite-only leaderboard event-list stub. |
| `ADMIN_STUB` | `1` enables Vite-only fake admin authentication/updates. Express has no stub-login mode. |
| `REVRUSH_STUB` | `1` enables the Vite-only unavailable RevRush schedule stub. |
| `ADCOM_CALCULATOR_BENCHMARK` | Optional output path for deep-chain benchmark measurements; keep generated results outside the repository. |

Playwright sets all three stubs itself. Leave them unset in ordinary development/deployment. Stop any manually started Vite on the test port before testing: Playwright reuses an existing server and cannot retrofit its stub environment.

## Checks

Run all four from the repository root:

```sh
npx tsc --noEmit
npx vitest run
npm run build
PW_PORT=5211 npx playwright test
```

Playwright covers Pixel 7 and 1280×800 desktop Chromium, with intentional width-specific skips. Install its Chromium runtime with `npx playwright install chromium` if missing. `density.spec.ts:16` has a known layout race; rerun it alone before diagnosing a failure. Its geometry checks now wait for the banner/font layout.

The unit suite includes independent regressions, committed golden traces/frozen mission balances, live balance rules, calculation and save-failure cases, and direct Express handlers using local fake OAuth/assets/upstream services. Tests do not read a historical branch or recapture expected output from legacy code. API integration browser specs replace the stub responses as needed; they do not call live Discord or update real assets. The RevRush fixture test rejects URL-like content and the configured token value without printing secrets.

`tests/scenarios/README.md` is the deferred in-game validation worksheet. Its result slots intentionally remain empty until the owner records measurements. Filled scenarios should become self-contained unit fixtures with independently observed results.

## Docker and deployment

`Dockerfile` builds both frontend entries in a Node stage, including Vite's build-time stub module, then copies only production dependencies, server code and `dist/` into the runtime stage. Stub factories are not enabled by a production build. `docker-compose.yml` joins the external `adcom-sites` network and exposes the configured app port on localhost. The assets container must join that network separately.

For an owner-authorized local container update, `./build.sh` creates the network if needed, sets the commit identifier and builds/starts Compose. Do not run it against someone else's running environment as part of frontend checks. To run a built app outside Docker, use `npm run build` then `npm start` with a backend-reachable asset base and an available port.

The beta uses a separate VPS checkout, port and Compose project, with its own domain/reverse proxy. After reviewing the local branch, the owner fast-forwards `new-tracker`, updates the beta checkout and runs the deployment there:

```sh
COMMIT_HASH=$(git rev-parse --short HEAD) docker compose -p adcom-mission-tracker-beta up -d --build
```

This command is deployment documentation, not an instruction to execute during an autonomous rebuild. Nothing is pushed or deployed by the public-beta work. The repository's deploy workflow targets `master`; keep the beta isolated from that live checkout. A separate domain has its own browser storage, so no production save migration occurs during beta verification.

Reverse proxy the site under its configured mount path (normally `/adcom-mission-tracker/`). Publicly proxy only the asset service's `/assets/` path. Its root status and update endpoints remain private. Register a separate exact Discord callback URI per local/beta/production environment and configure HTTPS so session cookies are Secure. The admin page uses Discord `identify`, signed one-hour sessions, allowlist checks, one-use OAuth state, CSRF and update rate limits. Asset passwords are still supplied per update and are never saved. Missing Discord configuration fails closed. The old unprotected `/api/import` route has been removed; local save import lives in Settings.

## Code map and behavior notes

| Location | Responsibility |
|---|---|
| `client/src/domain/` | Pure game text, missions, ranks, schedules, researchers, rewards, sources, Reference, palettes and RevRush rules. |
| `client/src/engine/` | Shared production/goal math, ordinary ETA Worker and separate Planner/search Worker. |
| `client/src/features/` | Game View, missions, calculator, Production/Custom Objective, Planner, Reference, leaderboard, schedule, Help, settings and shell. |
| `client/src/content/help/` | Owner-editable Markdown topics. See [Help authoring](docs/help-authoring.md). |
| `client/src/storage/` | Versioned document schemas, validation, migration and local persistence. |
| `client/src/state/` | Zustand session/store and URL navigation. |
| `client/src/admin/` | Separate authenticated data administration entry. |
| `client/src/ui/`, `client/src/styles.css` | Shared controls, tokens and styles. |
| `server/` | Admin, leaderboard, RevRush and palette handlers/helpers. |
| `scripts/` | Build-time Vite test stubs. |
| `tests/fixtures/`, `tests/golden/`, `tests/regression/`, `tests/support/` | Stored independent inputs/expectations and live-asset loading/rules. |
| `tests/e2e/`, `tests/scenarios/` | Browser checks and deferred in-game validation cases. |

The three calculator tiers remain separate: the ordinary mission ETA, Production's Custom Objective, and the collapsed **For power users** Planner in every calculator's Options. Shared counts/research/trades are never automatically projected into the player's inputs. Plan purchases pay real costs; best split enforces thirty-minute gaps and reports the bounded search's plan. Average production, fixed current RevRush multipliers and selected welcome-back session behavior are explicit Planner limits. See [Planner mechanics](docs/planner.md), [timing inventory](docs/timing.md) and [RevRush integration](docs/revrush.md).

Local storage uses three primary `adcom-mission-tracker:v2:` documents: settings and one per game, with Motherland/events inside each game. Old keys are deleted only after all new documents are written, read back and validated. Failure preserves old data; backups, size limits, safe recovery, export/import preview and reset scopes are described in [save mechanics](docs/saves.md). Cloud accounts/sync are outside this beta.

`NEW_TRACKER_PROGRESS.md` is the dated handoff log and current owner-only blocker list. `PUBLIC_BETA_HANDOFF.md` records the final scope/decisions; newest detailed work plans are at the top of `PLAN_HISTORY.md`.

## Contributors
The primary maintainer of this website is Enigma since 2022 with Catster providing additional support. Zephyron is the original creator of the Mission/Capsule Tracker and FAQ documents.

### Asset Contributors
* AdCom Wiki (Icons at launch).
* Eris (event icons).
* Julian (Emoji selection, development assistance).
* Phil109 (Crusade icons, development assistance).
* The_Random_Guy (Balance data at launch).
* Vdisco (Propaganda boost animations).

### Code Contributors
* EdricChan (Bugfix, suggestions).
* Enigma (Several features and assistance).
* Manifold0 (Some dark mode styling).
* Skylark (Improved input parsing).
* The-Snide-Sniper (Bugfix, suggestions).

Special thanks to anybody else that has submitted issues or written pull requests!

## Contributing
I welcome any feedback, bug reports, or pull requests.

If you have any questions, comments, or suggestions, please visit the #engineering channel in the [unofficial AdCom Discord](https://discord.gg/VPa4WTM). We are always happy to help.

## License
All files in this repository may be modified or redistributed with credit given to the current owner (Darren R. Skidmore / Enigma) or original owner (Zephyron), given that it ascribes to the Hyper Hippo Fan Content Policy and all legal stipulations.

This material is not official and is not endorsed by Hyper Hippo. For more information, see Hyper Hippo’s Fan Content Policy: (https://hyperhippo.com/fan-content-policy/)
