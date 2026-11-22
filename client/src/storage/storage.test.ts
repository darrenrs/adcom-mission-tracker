import { describe, expect, it } from 'vitest';
import fixture from '../../../tests/fixtures/saves/legacy.json';
import { BACKUP_LIMIT, createTrackerStorage, GAME_LIMIT, trimGame, V2_PREFIX } from './storage';
import { freshGame, freshScope, utf8Size, validBundle } from './documents';
import { oldTrackerKey } from './migration';

export function memoryBackend(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k)
  };
}
const now = () => 2_000_000_000_000;
const options = { now };
describe('v2 local saves', () => {
  it('migrates every key family, prefers prefixed values and leaves zero old tracker keys', () => {
    const backend = memoryBackend(fixture);
    const storage = createTrackerStorage(backend, options);
    expect([...backend.map.keys()].filter(oldTrackerKey)).toEqual([]);
    // List what is left rather than trusting oldTrackerKey, so a key missing from that list fails here.
    expect([...backend.map.keys()].filter((key) => !key.startsWith(V2_PREFIX)).sort()).toEqual(['PlayerId', 'gng-save', 'playerId']);
    // PlayerId and playerId are kept for now (owner, 21 November 2026), though the ID still carries over.
    expect(backend.map.get('PlayerId')).toBe('ABC123');
    expect(storage.settings()).toMatchObject({
      theme: 'dark',
      howToUseVisible: false,
      playerId: 'ABC123',
      completedVisible: { adcom: false }
    });
    expect(storage.game('adcom')).toMatchObject({ rank: 12, currentMode: 'event', abGroups: ['Test|A', 'Other|B'] });
    expect(storage.scope('adcom', null)).toMatchObject({
      completed: ['M1', 'M2'],
      completionTimes: { M1: 1000 },
      missionProgress: { M3: -100 },
      activeIndustry: 'farming',
      etas: { M3: 5000, M4: 9000 },
      form: { ResearcherLevels: { PropagandaBoost: 0, R1: 0 }, Counts: { potato: { potato: 100, TimeStamp: 1000 } } }
    });
    expect(storage.scope('adcom', '1700000000000')).toMatchObject({
      completed: ['E1'],
      completionTimes: { E1: 2000 },
      missionProgress: { E2: 3 },
      activeIndustry: 'land',
      etas: { E2: 7000 }
    });
    expect(storage.game('ages').motherland).toMatchObject({ completed: ['A1'], missionProgress: { A3: 8 } });
    expect(storage.game('ages').events['1700000000000']?.completed).toEqual(['A2']);
    expect(backend.map.get('playerId')).toBe('KEEP');
    expect(backend.map.get('gng-save')).toBe('OTHER');
    expect(validBundle(JSON.parse(storage.exportSave()))).toBe(true);
  });
  it('does not delete old keys when the second document write fails; retries next visit', () => {
    const backend = memoryBackend(fixture);
    const set = backend.setItem;
    let fail = true;
    backend.setItem = (key, value) => {
      if (fail && key === V2_PREFIX + 'adcom') throw new Error('quota');
      set(key, value);
    };
    const storage = createTrackerStorage(backend, options);
    expect(storage.scope('adcom', null).completed).toEqual(['M1', 'M2']);
    for (const [key, value] of Object.entries(fixture)) expect(backend.map.get(key)).toBe(value);
    expect(backend.map.has(V2_PREFIX + 'settings')).toBe(false);
    storage.updateSettings((s) => {
      s.theme = 'light';
    });
    expect(backend.map.get('adcom-mission-tracker:StyleConfig')).toBe('light');
    fail = false;
    const retry = createTrackerStorage(backend, options);
    expect(retry.settings().theme).toBe('light');
    expect([...backend.map.keys()].filter(oldTrackerKey)).toEqual([]);
  });
  it('does not delete old keys if read-back validation fails', () => {
    const backend = memoryBackend(fixture);
    const get = backend.getItem;
    backend.getItem = (k) => (k === V2_PREFIX + 'ages' ? '{}' : get(k));
    createTrackerStorage(backend, options);
    for (const [key, value] of Object.entries(fixture)) expect(backend.map.get(key)).toBe(value);
  });
  it('keeps a previous good backup and recovers corrupt primaries with a notice', () => {
    const backend = memoryBackend();
    let storage = createTrackerStorage(backend, options);
    storage.updateSettings((s) => {
      s.theme = 'dark';
    });
    storage.updateSettings((s) => {
      s.theme = 'light';
    });
    backend.map.set(V2_PREFIX + 'settings', 'broken');
    storage = createTrackerStorage(backend, options);
    expect(storage.settings().theme).toBe('dark');
    expect(storage.notices().join(' ')).toContain('Recovered');
  });
  it('rejects a corrupt backup too and tells the player', () => {
    const backend = memoryBackend({ [V2_PREFIX + 'adcom']: '{}', [V2_PREFIX + 'adcom:backup']: '{}' });
    const storage = createTrackerStorage(backend, options);
    expect(storage.notices().join(' ')).toContain('could not be read');
    expect(storage.game('adcom').rank).toBe(1);
  });
  it('copies an unreadable save aside before starting fresh, and exports and re-imports with it', () => {
    const backend = memoryBackend({ [V2_PREFIX + 'adcom']: '{"rank":', [V2_PREFIX + 'adcom:backup']: '{}' });
    const storage = createTrackerStorage(backend, options);
    expect(storage.notices().join(' ')).toContain('The unreadable copy is kept');
    expect(JSON.parse(backend.map.get(V2_PREFIX + 'adcom:unreadable')!)).toEqual([{ keptAt: now(), primary: '{"rank":', backup: '{}' }]);
    const exported = JSON.parse(storage.exportSave());
    expect(exported.unreadableCopies.adcom[0].primary).toBe('{"rank":');
    // A second failure adds to the copies instead of replacing the first.
    backend.map.set(V2_PREFIX + 'adcom', 'broken again');
    backend.map.delete(V2_PREFIX + 'adcom:backup');
    createTrackerStorage(backend, options);
    expect(JSON.parse(backend.map.get(V2_PREFIX + 'adcom:unreadable')!).map((c: { primary: string }) => c.primary)).toEqual([
      '{"rank":',
      'broken again'
    ]);
    const other = createTrackerStorage(memoryBackend(), options);
    other.importSave(JSON.stringify(exported));
    expect(other.game('adcom').rank).toBe(1);
  });
  it('leaves an unreadable save untouched when it cannot be copied aside', () => {
    const backend = memoryBackend({ [V2_PREFIX + 'adcom']: 'broken', [V2_PREFIX + 'settings']: 'also broken' });
    const set = backend.setItem;
    backend.setItem = (key, value) => {
      if (key.endsWith(':unreadable')) throw new Error('quota');
      set(key, value);
    };
    const storage = createTrackerStorage(backend, options);
    expect(storage.notices().join(' ')).toContain('could not be copied aside');
    storage.updateGame('adcom', (game) => {
      game.rank = 5;
    });
    storage.updateSettings((settings) => {
      settings.theme = 'dark';
    });
    expect(storage.game('adcom').rank).toBe(5);
    expect(backend.map.get(V2_PREFIX + 'adcom')).toBe('broken');
    expect(backend.map.get(V2_PREFIX + 'settings')).toBe('also broken');
    // The readable game is still saved normally.
    storage.updateGame('ages', (game) => {
      game.rank = 3;
    });
    expect(JSON.parse(backend.map.get(V2_PREFIX + 'ages')!).rank).toBe(3);
  });
  it('round trips an export and validates before replacing anything', () => {
    const a = createTrackerStorage(memoryBackend(fixture), options);
    const backend = memoryBackend();
    const b = createTrackerStorage(backend, options);
    const before = b.exportSave();
    for (const text of ['{}', 'bad', JSON.stringify({ ...JSON.parse(before), schemaVersion: 3 })])
      expect(() => b.importSave(text)).toThrow();
    expect(b.exportSave()).toBe(before);
    b.importSave(a.exportSave());
    expect(b.game('ages')).toEqual(a.game('ages'));
  });
  it('rolls back every primary if import fails partway through', () => {
    const backend = memoryBackend();
    const storage = createTrackerStorage(backend, options);
    const before = new Map(backend.map);
    const replacement = createTrackerStorage(memoryBackend(fixture), options).exportSave();
    const set = backend.setItem;
    let once = true;
    backend.setItem = (k, v) => {
      if (once && k === V2_PREFIX + 'ages') {
        once = false;
        throw new Error('quota');
      }
      set(k, v);
    };
    expect(() => storage.importSave(replacement)).toThrow();
    for (const [k, v] of before) expect(backend.map.get(k)).toBe(v);
    expect(storage.settings().theme).toBe('system');
  });
  it('rejects non-finite/unsafe/deeply invalid imported values', () => {
    const storage = createTrackerStorage(memoryBackend(), options);
    const doc = JSON.parse(storage.exportSave());
    doc.games.adcom.motherland.form.ResearcherLevels.R1 = -1;
    expect(() => storage.importSave(JSON.stringify(doc))).toThrow();
    expect(() => storage.importSave(storage.exportSave().replace('"theme": "system"', '"theme": "system", "__proto__": {}'))).toThrow();
  });
  it('trims oldest ended events until UTF-8 JSON fits, protecting current and future events', () => {
    const game = freshGame(now());
    for (const end of ['1000', '2000', String(now() + 1000)]) {
      game.events[end] = { ...freshScope(), plans: { note: 'é'.repeat(220_000) } };
    }
    const removed = trimGame(game, now());
    expect(removed).toEqual(['1000']);
    expect(game.events['2000']).toBeDefined();
    expect(game.events[String(now() + 1000)]).toBeDefined();
    expect(utf8Size(game)).toBeLessThanOrEqual(GAME_LIMIT);
  });
  it('does not drop Motherland or a running event when neither can fit', () => {
    const game = freshGame(now());
    game.motherland.plans = { note: 'x'.repeat(GAME_LIMIT) };
    game.events[String(now() + 1000)] = freshScope();
    expect(trimGame(game, now())).toEqual([]);
    expect(utf8Size(game)).toBeGreaterThan(GAME_LIMIT);
  });
  it('omits backups of large documents and bounds the normal storage footprint', () => {
    const backend = memoryBackend();
    const storage = createTrackerStorage(backend, options);
    storage.updateGame('adcom', (g) => {
      g.motherland.plans = { note: 'x'.repeat(BACKUP_LIMIT + 1) };
    });
    expect(backend.map.has(V2_PREFIX + 'adcom:backup')).toBe(false);
    const bytes = [...backend.map].reduce((sum, [key, value]) => sum + 2 * (key.length + value.length), 0);
    expect(bytes).toBeLessThan(2 * GAME_LIMIT);
  });
  it('keeps edits usable when private mode refuses all storage', () => {
    const backend = memoryBackend();
    backend.getItem = () => {
      throw new Error('denied');
    };
    backend.setItem = () => {
      throw new Error('denied');
    };
    const storage = createTrackerStorage(backend, options);
    storage.updateSettings((s) => {
      s.theme = 'dark';
    });
    storage.updateScope('adcom', null, (s) => {
      s.completed = ['M1'];
    });
    expect(storage.settings().theme).toBe('dark');
    expect(storage.scope('adcom', null).completed).toEqual(['M1']);
    expect(storage.notices().length).toBeGreaterThan(0);
  });
  it('resets only tracker saves and prevents old values returning', () => {
    const backend = memoryBackend(fixture);
    const storage = createTrackerStorage(backend, options);
    storage.resetAll();
    expect(storage.scope('adcom', null).completed).toEqual([]);
    expect([...backend.map.keys()].filter(oldTrackerKey)).toEqual([]);
    expect(backend.map.get('gng-save')).toBe('OTHER');
  });
  it('updates one scope without losing another scope or game', () => {
    const storage = createTrackerStorage(memoryBackend(fixture), options);
    storage.updateScope('adcom', null, (s) => {
      s.activeIndustry = 'mining';
    });
    expect(storage.scope('adcom', '1700000000000').completed).toEqual(['E1']);
    expect(storage.game('ages').motherland.completed).toEqual(['A1']);
  });
});
it('never deletes an old key until all documents have been read back successfully', () => {
  const backend = memoryBackend(fixture);
  const get = backend.getItem,
    remove = backend.removeItem;
  const verified = new Set<string>();
  backend.getItem = (key) => {
    const value = get(key);
    if (key.startsWith(V2_PREFIX) && value && JSON.parse(value).schemaVersion === 2) verified.add(key);
    return value;
  };
  backend.removeItem = (key) => {
    if (oldTrackerKey(key))
      expect([...verified]).toEqual(expect.arrayContaining([V2_PREFIX + 'settings', V2_PREFIX + 'adcom', V2_PREFIX + 'ages']));
    remove(key);
  };
  createTrackerStorage(backend, options);
  expect([...backend.map.keys()].filter(oldTrackerKey)).toEqual([]);
});
it('restores a failed ordinary write and preserves the edit in memory', () => {
  const backend = memoryBackend();
  const storage = createTrackerStorage(backend, options);
  const before = backend.map.get(V2_PREFIX + 'settings');
  const get = backend.getItem;
  let corrupt = true;
  backend.getItem = (k) => (k === V2_PREFIX + 'settings' && corrupt ? 'broken' : get(k));
  storage.updateSettings((s) => {
    s.theme = 'dark';
  });
  corrupt = false;
  expect(backend.map.get(V2_PREFIX + 'settings')).toBe(before);
  expect(storage.settings().theme).toBe('dark');
});
it('copies the shared leaderboard ID only before v2 settings exist', () => {
  const backend = memoryBackend();
  const storage = createTrackerStorage(backend, options);
  expect(storage.settings().playerId).toBe('');
  backend.map.set('playerId', 'ABC123');
  expect(createTrackerStorage(backend, options).settings().playerId).toBe('');
  expect(backend.map.get('playerId')).toBe('ABC123');
});
