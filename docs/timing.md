# Timestamp rules

All stored times are UTC epoch milliseconds. Date/time text uses the browser's language and time zone; there is no date-format preference. Durations do not depend on time zone or daylight saving. Schedule timestamps without a suffix are interpreted as UTC by `getScheduleTimeMillis`; calendar days advance by local date rather than fixed 24-hour intervals.

| Stored time | Location | Set by | Read by / behavior |
|---|---|---|---|
| `updatedAt` | Each `v2:settings`, `v2:adcom`, `v2:ages` document | The storage module on an edit or import | Save versioning and future conflict handling; not used to project counts |
| `exportedAt` | Export file wrapper | Export | Support/import inspection; never used as a gameplay clock |
| Event identity/end | `v2:<game>.events[<endMillis>]` | Schedule selection / migration | Separates event scopes; ended-event trimming orders these numeric end instants |
| `completionTimes[missionId]` | Scope | Clicking complete, or one bulk action's current instant for newly completed missions | Completion metadata. Undo removes that mission's time. Bulk operations retain existing times and use one action time for newly completed missions |
| `form.Counts[resource].TimeStamp` | Scope form | A valid resource/generator/progress edit | Audit time of that group's last edit; no automatic production projection |
| `form.Counts.comrade.TimeStamp` | Scope form | A valid comrade-count edit | Audit only. Changing comrades/sec does not pretend the comrade stock changed |
| `cycleEnds[generatorId]` | Scope | A valid Time left edit: edit instant + entered duration | Visible calculator reconstructs remaining cycle time each second, retaining raw text while that field is focused. Expired fields display empty and contribute unknown cycle progress. Past instants may remain stored until the next edit/reset; they never restart a cycle. An empty edit removes the instant. Invalid edits keep the last valid saved value |
| `etas[missionId]` | Scope, all Motherland ranks together | That mission's calculator only | Mission rows count down to the finish instant; elapsed values say Complete?. No background computation or stale markers on list rows |
| `results[missionId].calculatedAt` | Scope | Instant the calculation is submitted to the Worker | Labels when inputs were submitted; compute latency does not extend the ETA |
| `results[missionId].finish` | Scope | Submission instant + computed seconds | Reopened calculator shows the finish timestamp and remaining time rather than a blank result. An expired result says Complete? |
| Result range | `results[missionId].low/high` | That calculation's range durations | Display counts down from `calculatedAt + duration`; it is not a new simulation |

Inputs remain exactly the entered, formatted values. Leaving a calculator, reopening it or allowing time to pass does not project saved stocks forward. A stable value fingerprint excludes edit timestamps and object-property order. If the current inputs differ, the calculator says they changed since the saved calculation; it keeps the old finish until a new calculation finishes. Invalid edits cannot overwrite the prior result. An authoritative impossible calculation clears that mission's old ETA/result.

Only the visible calculator recalculates after 600 ms without another edit, in the existing Web Worker. Calculate remains available. Stale in-flight replies are ignored. Reopening alone and countdown ticks do not submit calculations; off-screen missions never recalculate. Deepest live AdCom/Ages event chains (nine tiers, offline, target 1e250, known-cycle ranges) took approximately 11 ms and 9 ms locally before enabling this behavior. `tests/performance/calculator.test.ts` verifies those cases without a flaky timing threshold; `ADCOM_CALCULATOR_BENCHMARK` optionally writes measurements outside the repository.

Completing a mission removes its saved ETA and result; undo does not restore them. Input edits and the event's end do not silently delete an existing ETA. The calculator explicitly identifies finishes after event end. Mission lists keep the saved finish as requested. A new calculation can replace or remove only its own mission's saved value.

JavaScript Date supports instants through 8.64e15 milliseconds. Finishes outside that range are not saved; the current calculator still displays the computed duration. Stored timestamps are validated on read/import. No counts are imported or projected by a separate button.

## Server and transient clocks

Leaderboard event start/end times are UTC instants supplied by the schedule/upstream. Player joined/updated timestamps are upstream reporting times, not fetch times. Server-generated `fetchedAt` records each player-response fetch and `boardFetchedAt` the cached full board's fetch; ISO strings carry UTC and the browser localizes display. Event cache TTL is ten minutes, full-board TTL one minute, and player results are never cached. None of these times changes typed counts or a saved mission ETA.

The admin's signed state cookie expires ten minutes after sign-in starts; its one-use server nonce has the same expiry. Signed admin sessions expire one hour after successful allowlisted sign-in. Rate-limit windows are server epoch-millisecond deadlines. Asset `jobCompleteAt` is read from asset status and localized for display, never substituted for a game-data clock. These times are not browser save documents.

Generator animation/click timers are transient browser clocks; animation does not increase entered counts. Countdown hooks only redraw text. Backups retain the previous document's own `updatedAt`, not the time its copy was made. No client or server clock synchronizes with the game's device clock; the measurements assume the browser's current clock is correct.
