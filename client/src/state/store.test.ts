import { describe, expect, it } from 'vitest';
import type { GameData } from '@/domain/gameData';
import type { Balance, Mission } from '@/domain/types';
import { STORAGE_PREFIX, createTrackerStorage } from '@/storage/storage';
import { createTrackerStore, type TrackerDeps } from './store';

const mission = (id: string, rank: number): Mission => ({
  Id: id,
  Rank: rank,
  Condition: { ConditionType: 'ResourceQuantity', ConditionId: 'potato', Threshold: 1 },
  Reward: { Reward: 'Gacha', RewardId: 'wood' }
});

const evergreen: Balance = {
  Missions: [mission('m1', 1), mission('m2', 1), mission('m3', 1), mission('m4', 1), mission('n1', 2), mission('n2', 2)],
  Ranks: [
    { Rank: '1', Missions: '0', ActiveMissionCount: 3 },
    { Rank: '2', Missions: '0', ActiveMissionCount: 1 }
  ]
};

const data: GameData = {
  balances: { evergreen },
  schedule: { LteBalanceData: [], LteOneOff: [], LteSchedule: [] },
  localizationBase64: btoa('a=b')
} as unknown as GameData;

function memoryBackend(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key)
  };
}

function setup(initial: Record<string, string> = {}, search = '?mode=evergreen') {
  const backend = memoryBackend(initial);
  const location = { search };
  const deps: TrackerDeps = {
    storage: createTrackerStorage(backend),
    loadData: async () => data,
    runtime: { titleIds: { adcom: '6bf5', ages: 'dc4bb' }, assetBaseByTitleId: {} },
    now: () => 1000,
    search: () => location.search
  };
  return { backend, location, store: createTrackerStore(deps) };
}

const ids = (list: { Id: string }[] | undefined) => list?.map((m) => m.Id);

describe('tracker store', () => {
  it('moves a mission both ways and saves under the prefix', async () => {
    const { store, backend } = setup();
    await store.getState().boot();

    store.getState().clickMission('m1');
    expect(ids(store.getState().session?.board.completed)).toEqual(['m1']);
    expect(ids(store.getState().session?.board.current)).toEqual(['m2', 'm3', 'm4']);
    expect(JSON.parse(backend.map.get(`${STORAGE_PREFIX}v2:adcom`)!).motherland.completed).toEqual(['m1']);
    expect(backend.map.has('main-Completed')).toBe(false);

    store.getState().clickMission('m1');
    expect(ids(store.getState().session?.board.current)).toEqual(['m1', 'm2', 'm3']);
    expect(store.getState().session?.completionTimes).toEqual({});
  });

  it('continues a legacy save', async () => {
    const { store } = setup({ 'main-Completed': 'm2', CurrentMode: 'main', 'main-CurrentRank': '1' }, '');
    await store.getState().boot();

    expect(ids(store.getState().session?.board.completed)).toEqual(['m2']);
    expect(ids(store.getState().session?.board.current)).toEqual(['m1', 'm3', 'm4']);
  });

  it('does not rebuild the board for a page change, but does for a rank change', async () => {
    const { store, location } = setup();
    await store.getState().boot();
    const before = store.getState().session;

    location.search = '?mode=evergreen&view=production';
    store.getState().syncLocation();
    expect(store.getState().session).toBe(before);

    location.search = '?rank=2';
    store.getState().syncLocation();
    expect(store.getState().session?.board.evergreenRank).toBe(2);
    expect(ids(store.getState().session?.board.current)).toEqual(['n1']);
  });

  it('starts with propaganda on and keeps an explicit off', async () => {
    const fresh = setup();
    await fresh.store.getState().boot();
    expect(fresh.store.getState().session?.form.ResearcherLevels['PropagandaBoost']).toBe(1);

    const form = (levels: Record<string, number>) => ({ 'main-FormValues': JSON.stringify({ ResearcherLevels: levels }) });
    const off = setup(form({ PropagandaBoost: 0 }));
    await off.store.getState().boot();
    expect(off.store.getState().session?.form.ResearcherLevels['PropagandaBoost']).toBe(0);

    const silent = setup(form({ RS0001: 2 }));
    await silent.store.getState().boot();
    expect(silent.store.getState().session?.form.ResearcherLevels).toEqual({ PropagandaBoost: 1, RS0001: 2 });
  });

  it('loads a saved custom researcher value as level 0', async () => {
    const { store } = setup({
      'main-FormValues': JSON.stringify({ ResearcherLevels: { RS0001: -1, RS0002: 3 }, ResearcherOverrides: { RS0001: 12 } })
    });
    await store.getState().boot();
    const form = store.getState().session?.form;
    expect(form?.ResearcherLevels).toMatchObject({ RS0001: 0, RS0002: 3 });
    expect(form).not.toHaveProperty('ResearcherOverrides');
  });

  it("copies the old leaderboard site's player ID once, and then keeps its own", async () => {
    const backend = memoryBackend({});
    const deps = (legacy: string | null): TrackerDeps => {
      if (legacy) backend.map.set('playerId', legacy);
      return {
        storage: createTrackerStorage(backend),
        loadData: async () => data,
        runtime: { titleIds: { adcom: '6bf5', ages: 'dc4bb' }, assetBaseByTitleId: {} },
        now: () => 1000,
        search: () => ''
      };
    };
    expect(createTrackerStore(deps('abc123')).getState().settings.playerId).toBe('ABC123');

    const store = createTrackerStore(deps('ffff'));
    expect(store.getState().settings.playerId).toBe('ABC123');
    store.getState().setPlayerId('DEF456');
    expect(createTrackerStore(deps('ffff')).getState().settings.playerId).toBe('DEF456');
    expect(
      createTrackerStore({ ...deps('not an id'), storage: createTrackerStorage(memoryBackend({})) }).getState().settings.playerId
    ).toBe('');
  });

  it('resets one mode without touching other tools', async () => {
    const { store, backend } = setup({ playerId: 'abc' });
    await store.getState().boot();
    store.getState().clickMission('m1');
    store.getState().resetMode();

    expect(store.getState().session?.board.completed).toEqual([]);
    expect(backend.map.get('playerId')).toBe('abc');
  });

  it('keeps theme on system unless the player picks one', async () => {
    const { store, backend } = setup();
    await store.getState().boot();
    expect(store.getState().settings.theme).toBe('system');

    store.getState().setTheme('dark');
    expect(JSON.parse(backend.map.get(`${STORAGE_PREFIX}v2:settings`)!).theme).toBe('dark');

    store.getState().setTheme('system');
    expect(JSON.parse(backend.map.get(`${STORAGE_PREFIX}v2:settings`)!).theme).toBe('system');
  });

  it('reports a failed load', async () => {
    const { store } = setup();
    const failing = createTrackerStore({
      storage: createTrackerStorage(memoryBackend()),
      loadData: async () => {
        throw new Error('502');
      },
      runtime: { titleIds: { adcom: '6bf5', ages: 'dc4bb' }, assetBaseByTitleId: {} },
      now: () => 0,
      search: () => ''
    });
    await failing.getState().boot();
    expect(failing.getState().status).toBe('error');
    expect(failing.getState().error).toContain('502');
    expect(store.getState().status).toBe('loading');
  });
});

describe('leaderboard status', () => {
  const boot = (load: TrackerDeps['loadLeaderboardEvents'], search = '?mode=evergreen') => {
    const deps: TrackerDeps = {
      storage: createTrackerStorage(memoryBackend()),
      loadData: async () => data,
      runtime: { titleIds: { adcom: '6bf5', ages: 'dc4bb' }, assetBaseByTitleId: {} },
      now: () => 1000,
      search: () => search,
      loadLeaderboardEvents: load
    };
    const store = createTrackerStore(deps);
    return { store, done: store.getState().boot() };
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  it('checks, then connects when the API answers', async () => {
    let answer: (events: []) => void = () => undefined;
    const { store, done } = boot(() => new Promise((resolve) => (answer = resolve)));
    expect(store.getState().leaderboardStatus).toBe('checking');
    await done;
    expect(store.getState().leaderboardStatus).toBe('checking');
    answer([]);
    await settle();
    expect(store.getState().leaderboardStatus).toBe('connected');
  });

  it('is unavailable when the API fails', async () => {
    const { store, done } = boot(() => Promise.reject(new Error('down')));
    await done;
    await settle();
    expect(store.getState().leaderboardStatus).toBe('unavailable');
  });

  it('is none for Ages', async () => {
    const { store, done } = boot(async () => [], '?title=ages&mode=evergreen');
    await done;
    await settle();
    expect(store.getState().leaderboardStatus).toBe('none');
  });
});

describe('saved calculation timing', () => {
  it('anchors to submission, persists metadata, and removes ETA/results when completed', async () => {
    const { store, backend } = setup();
    await store.getState().boot();
    store.getState().saveEta('m1', 60, { calculatedAt: 500, fingerprint: 'inputs', low: 55, high: 65 });
    expect(store.getState().session?.etas.m1).toBe(60500);
    expect(store.getState().session?.saved.results.m1).toMatchObject({ finish: 60500, calculatedAt: 500, fingerprint: 'inputs' });
    store.getState().updateForm((form) => {
      form.Trades.TotalComrades = 2;
    });
    expect(store.getState().session?.etas.m1).toBe(60500);
    store.getState().clickMission('m1');
    expect(store.getState().session?.etas.m1).toBeUndefined();
    expect(store.getState().session?.saved.results.m1).toBeUndefined();
    const saved = JSON.parse(backend.map.get(`${STORAGE_PREFIX}v2:adcom`)!);
    expect(saved.motherland.results.m1).toBeUndefined();
    store.getState().clickMission('m1');
    expect(store.getState().session?.etas.m1).toBeUndefined();
  });
  it('keeps calculator preferences independently of typed counts and clears impossible ETAs', async () => {
    const { store } = setup();
    await store.getState().boot();
    store.getState().updateForm((f) => {
      f.Trades.TotalComrades = 9;
    });
    store.getState().updateSaved((s) => {
      s.calculator = { mode: 'offline', autobuy: true, comradesOnly: true };
    });
    expect(store.getState().session?.form.Trades.TotalComrades).toBe(9);
    store.getState().saveEta('m1', 60);
    store.getState().saveEta('m1', Infinity);
    expect(store.getState().session?.etas.m1).toBeUndefined();
  });
  it('records bulk completion times using the action time and clears those mission ETAs', async () => {
    const { store } = setup();
    await store.getState().boot();
    store.getState().saveEta('m1', 60);
    store.getState().completeMissionsBefore('m4');
    expect(store.getState().session?.completionTimes).toMatchObject({ m1: 1000, m2: 1000, m3: 1000, m4: 1000 });
    expect(store.getState().session?.etas.m1).toBeUndefined();
  });
});
it('gives each rank jump one completion instant and retains earlier times', async () => {
  let clock = 1000;
  const event = {
    Missions: Array.from({ length: 12 }, (_, i) => mission(`e${i}`, 1)),
    Ranks: [
      { Rank: '1', Missions: '0', ActiveMissionCount: 3 },
      ...['2', '3', '4'].map((Rank) => ({ Rank, Missions: '3', ActiveMissionCount: 3 }))
    ]
  };
  const store = createTrackerStore({
    storage: createTrackerStorage(memoryBackend()),
    loadData: async () => ({ ...data, balances: { evergreen, event } }),
    runtime: { titleIds: { adcom: '6bf5', ages: 'dc4bb' }, assetBaseByTitleId: {} },
    now: () => ++clock,
    search: () => '?title=adcom&mode=lte&balance=event'
  });
  await store.getState().boot();
  store.getState().saveEta('e0', 60);
  store.getState().advanceLte(2);
  const earlier = { ...store.getState().session!.completionTimes };
  expect(Object.keys(earlier)).toHaveLength(3);
  expect(new Set(Object.values(earlier)).size).toBe(1);
  expect(store.getState().session?.etas.e0).toBeUndefined();
  store.getState().advanceLte(3);
  expect(store.getState().session?.completionTimes).toMatchObject(earlier);
  expect(
    new Set(
      Object.entries(store.getState().session!.completionTimes)
        .filter(([id]) => !(id in earlier))
        .map(([, time]) => time)
    ).size
  ).toBe(1);
});
