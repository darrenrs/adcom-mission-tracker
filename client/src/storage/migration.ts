// Old key syntax exists only here: one-time migration and the failure-session fallback.
import { emptyFormValues, type FormValues } from '@/engine/model';
import { freshGame, freshScope, freshSettings, safeJsonValue, validForm, type GameKey, type SaveBundle, type ScopeSave } from './documents';
export type Backend = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
export const PREFIX = 'adcom-mission-tracker:';
// Every global key the live tracker (master) and the beta wrote. surveyModalAck is the live tracker's survey notice.
const exact = new Set(['activeTitle', 'StyleConfig', 'HowToUseVisible', 'IconConfig', 'ListStyleActiveConfig', 'surveyModalAck']);
const pattern =
  /^(?:Ages-)?(?:CurrentMode|abTestGroups|main-(?:Completed|CompletedVisible|CurrentRank|CompletionTimes|FormValues|MissionProgress|ActiveIndustry|MissionEtas-\d+)|event-\d+-(?:Completed|CompletionTimes|FormValues|MissionEtas|MissionProgress|ActiveIndustry))$/;
// The owner's instruction (21 November 2026): do not delete PlayerId or playerId for now, with or without the prefix.
// They are still read so the player ID carries over, but they stay in storage.
const kept = new Set(['PlayerId', 'playerId']);
export const oldTrackerKey = (key: string) =>
  !kept.has(key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key) &&
  ((key.startsWith(PREFIX) && !key.startsWith(`${PREFIX}v2:`)) || exact.has(key) || pattern.test(key));
export function allKeys(backend: Backend): string[] {
  return Array.from({ length: backend.length }, (_, i) => backend.key(i)).filter((x): x is string => x !== null);
}
const parse = (raw: string | null): unknown => {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};
const numericMap = (x: unknown, nonnegative = false): Record<string, number> =>
  x && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(
        Object.entries(x).filter(
          ([k, v]) =>
            !['__proto__', 'constructor', 'prototype'].includes(k) &&
            typeof v === 'number' &&
            Number.isFinite(v) &&
            (!nonnegative || v >= 0)
        )
      )
    : {};
export function normalizeForm(value: unknown): FormValues {
  const fresh = emptyFormValues();
  if (!value || typeof value !== 'object' || !('ResearcherLevels' in value)) return fresh;
  const x = value as Partial<FormValues>;
  fresh.ResearcherLevels = {
    PropagandaBoost: 1,
    ...Object.fromEntries(Object.entries(numericMap(x.ResearcherLevels)).map(([k, v]) => [k, Math.max(v, 0)]))
  };
  fresh.Config = x.Config && safeJsonValue(x.Config) ? x.Config : {};
  if (x.Counts && typeof x.Counts === 'object')
    fresh.Counts = Object.fromEntries(
      Object.entries(x.Counts)
        .filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k))
        .map(([k, v]) => [k, numericMap(v)])
    );
  if (x.Trades) {
    fresh.Trades.TotalComrades = Number.isFinite(x.Trades.TotalComrades) && x.Trades.TotalComrades >= 0 ? x.Trades.TotalComrades : 1;
    fresh.Trades.Resource = Object.fromEntries(
      Object.entries(x.Trades.Resource || {})
        .filter(([k, v]) => v && typeof v.NextCost === 'string' && !['__proto__', 'constructor', 'prototype'].includes(k))
        .map(([k, v]) => [
          k,
          {
            NextCost: v!.NextCost,
            Count: Number.isFinite(v!.Count) ? v!.Count : 0,
            ComradesPerTrade: Number.isFinite(v!.ComradesPerTrade) ? v!.ComradesPerTrade : 0,
            TotalComrades: Number.isFinite(v!.TotalComrades) ? v!.TotalComrades : 0,
            IsInvalid: Boolean(v!.IsInvalid)
          }
        ])
    );
  }
  return validForm(fresh) ? fresh : emptyFormValues();
}
export function readLegacy(backend: Backend, now: number): { bundle: SaveBundle; oldKeys: string[] } {
  const keys = allKeys(backend);
  const read = (name: string) => backend.getItem(PREFIX + name) ?? backend.getItem(name);
  const settings = freshSettings(now);
  const theme = read('StyleConfig');
  if (theme === 'light' || theme === 'dark' || theme === 'ingame') settings.theme = theme;
  settings.howToUseVisible = read('HowToUseVisible') !== 'false';
  settings.playerId = read('PlayerId') ?? backend.getItem('playerId')?.trim().toUpperCase() ?? '';
  settings.activeTitle = read('activeTitle') === 'ages' ? 'ages' : 'adcom';
  const games = { adcom: freshGame(now), ages: freshGame(now) };
  for (const key of ['adcom', 'ages'] as GameKey[]) {
    const prefix = key === 'ages' ? 'Ages-' : '';
    const game = games[key];
    game.currentMode = read(prefix + 'CurrentMode') === 'event' ? 'event' : 'main';
    const rank = Number(read(prefix + 'main-CurrentRank'));
    if (Number.isInteger(rank) && rank > 0) game.rank = rank;
    game.abGroups = (read(prefix + 'abTestGroups') || '').split('||').filter(Boolean);
    settings.completedVisible[key] =
      read(prefix + 'main-CompletedVisible') === null
        ? read(prefix + 'main-Completed') === null
        : read(prefix + 'main-CompletedVisible') === 'true';
    const scopes = new Set(['main']);
    for (const name of keys) {
      const raw = name.startsWith(PREFIX) ? name.slice(PREFIX.length) : name;
      const match = new RegExp(`^${prefix}event-(\\d+)-`).exec(raw);
      if (match) scopes.add(`event-${match[1]}`);
    }
    for (const scope of scopes) {
      const state = freshScope();
      const base = prefix + scope + '-';
      state.completed = [...new Set((read(base + 'Completed') || '').split(',').filter(Boolean))];
      state.completionTimes = numericMap(parse(read(base + 'CompletionTimes')), true);
      state.form = normalizeForm(parse(read(base + 'FormValues')));
      state.missionProgress = numericMap(parse(read(base + 'MissionProgress')));
      state.activeIndustry = read(base + 'ActiveIndustry');
      if (scope === 'main')
        for (const name of keys) {
          const raw = name.startsWith(PREFIX) ? name.slice(PREFIX.length) : name;
          if (new RegExp(`^${prefix}main-MissionEtas-\\d+$`).test(raw)) Object.assign(state.etas, numericMap(parse(read(raw)), true));
        }
      else state.etas = numericMap(parse(read(base + 'MissionEtas')), true);
      if (scope === 'main') game.motherland = state;
      else game.events[scope.slice(6)] = state;
    }
  }
  return { bundle: { schemaVersion: 2, exportedAt: now, settings, games }, oldKeys: keys.filter(oldTrackerKey) };
}
/** After migration failure, continue persisting in the old format only for this session. */
export function writeLegacySession(backend: Backend, bundle: SaveBundle): void {
  const set = (k: string, v: string) => backend.setItem(PREFIX + k, v);
  const { settings, games } = bundle;
  set('activeTitle', settings.activeTitle);
  set('StyleConfig', settings.theme);
  set('HowToUseVisible', String(settings.howToUseVisible));
  set('PlayerId', settings.playerId);
  for (const key of ['adcom', 'ages'] as GameKey[]) {
    const prefix = key === 'ages' ? 'Ages-' : '';
    const game = games[key];
    set(prefix + 'CurrentMode', game.currentMode);
    set(prefix + 'main-CurrentRank', String(game.rank));
    set(prefix + 'abTestGroups', game.abGroups.join('||'));
    set(prefix + 'main-CompletedVisible', String(settings.completedVisible[key]));
    const save = (scope: string, state: ScopeSave) => {
      const base = prefix + scope + '-';
      set(base + 'Completed', state.completed.join(','));
      for (const [name, value] of Object.entries({
        CompletionTimes: state.completionTimes,
        FormValues: state.form,
        MissionProgress: state.missionProgress,
        ActiveIndustry: state.activeIndustry,
        ...(scope === 'main' ? { [`MissionEtas-${game.rank}`]: state.etas } : { MissionEtas: state.etas })
      })) {
        if (value === null) backend.removeItem(PREFIX + base + name);
        else set(base + name, name === 'ActiveIndustry' ? String(value) : JSON.stringify(value));
      }
    };
    save('main', game.motherland);
    for (const [end, state] of Object.entries(game.events)) save(`event-${end}`, state);
  }
}
