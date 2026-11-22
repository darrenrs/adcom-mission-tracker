import {
  freshGame,
  freshScope,
  freshSettings,
  utf8Size,
  validBundle,
  validGame,
  validScope,
  validSettings,
  type GameDocument,
  type GameKey,
  type SaveBundle,
  type ScopeSave,
  type SettingsDocument
} from './documents';
import { allKeys, normalizeForm, oldTrackerKey, PREFIX, readLegacy, writeLegacySession, type Backend } from './migration';
export const STORAGE_PREFIX = PREFIX;
export const V2_PREFIX = `${PREFIX}v2:`;
export const GAME_LIMIT = 1_048_576;
export const BACKUP_LIMIT = 524_288;
const UNREADABLE_SUFFIX = ':unreadable';
const names = ['settings', 'adcom', 'ages'] as const;
type Name = (typeof names)[number];
type Document = SettingsDocument | GameDocument;
const valid = (name: Name, x: unknown): x is Document => (name === 'settings' ? validSettings(x) : validGame(x));
const decode = (raw: string | null): unknown => {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
};
export interface TrackerStorage {
  settings(): SettingsDocument;
  game(key: GameKey): GameDocument;
  scope(key: GameKey, eventEnd: string | null): ScopeSave;
  updateSettings(change: (settings: SettingsDocument) => void): void;
  updateGame(key: GameKey, change: (game: GameDocument) => void): void;
  updateScope(key: GameKey, eventEnd: string | null, change: (scope: ScopeSave) => void): void;
  resetScope(key: GameKey, eventEnd: string | null): void;
  resetAll(): void;
  notices(): string[];
  subscribe(listener: () => void): () => void;
  exportSave(): string;
  inspectImport(raw: string): SaveBundle;
  importSave(raw: string): void;
}
export function trimGame(game: GameDocument, now: number): string[] {
  const removed: string[] = [];
  for (const end of Object.keys(game.events)
    .filter((x) => Number(x) < now)
    .sort((a, b) => Number(a) - Number(b))) {
    if (utf8Size(game) <= GAME_LIMIT) break;
    delete game.events[end];
    removed.push(end);
  }
  return removed;
}
export function createTrackerStorage(backend: Backend, { now = Date.now }: { now?: () => number } = {}): TrackerStorage {
  const listeners = new Set<() => void>();
  const messages: string[] = [];
  const notify = (message: string) => {
    if (!messages.includes(message)) {
      messages.push(message);
      for (const listener of listeners) listener();
    }
  };
  const fresh = (): SaveBundle => ({
    schemaVersion: 2,
    exportedAt: now(),
    settings: freshSettings(now()),
    games: { adcom: freshGame(now()), ages: freshGame(now()) }
  });
  let bundle = fresh();
  let legacySession = false;
  const document = (name: Name): Document => (name === 'settings' ? bundle.settings : bundle.games[name]);
  const replace = (name: Name, doc: Document) => {
    if (name === 'settings') bundle.settings = doc as SettingsDocument;
    else bundle.games[name] = doc as GameDocument;
  };
  const previousGood = new Map<Name, string>();
  // Documents whose unreadable text could not be copied aside: they are never overwritten this session.
  const readOnly = new Set<Name>();
  /** Copies an unreadable document aside before a fresh one replaces it, so it can still be exported or repaired. */
  const keepUnreadable = (name: Name, primary: string, backupText: string | null): boolean => {
    const key = V2_PREFIX + name + UNREADABLE_SUFFIX;
    try {
      const earlier = decode(backend.getItem(key));
      const copies = Array.isArray(earlier) ? earlier : [];
      const text = JSON.stringify([...copies, { keptAt: now(), primary, backup: backupText }]);
      backend.setItem(key, text);
      return backend.getItem(key) === text;
    } catch {
      return false;
    }
  };
  const unreadableCopies = (): Record<string, unknown> => {
    const copies: Record<string, unknown> = {};
    for (const name of names) {
      const kept = decode(backend.getItem(V2_PREFIX + name + UNREADABLE_SUFFIX));
      if (Array.isArray(kept)) copies[name] = kept;
    }
    return copies;
  };
  const verifyWrite = (name: Name, text: string) => {
    if (new TextEncoder().encode(text).length > BACKUP_LIMIT) backend.removeItem(V2_PREFIX + name + ':backup');
    backend.setItem(V2_PREFIX + name, text);
    const actual = backend.getItem(V2_PREFIX + name);
    if (actual !== text || !valid(name, decode(actual))) throw new Error('Save verification failed');
  };
  const backup = (name: Name, old: string | undefined, next: string) => {
    try {
      if (old && new TextEncoder().encode(next).length <= BACKUP_LIMIT && utf8Size(JSON.parse(old)) <= BACKUP_LIMIT)
        backend.setItem(V2_PREFIX + name + ':backup', old);
      else backend.removeItem(V2_PREFIX + name + ':backup');
    } catch {
      try {
        backend.removeItem(V2_PREFIX + name + ':backup');
      } catch {
        /* Session still usable. */
      }
      notify('A save backup could not be kept. Export your save for a separate copy.');
    }
  };
  const transaction = (next: SaveBundle) => {
    const before = new Map<Name, string | null>();
    for (const name of names) before.set(name, backend.getItem(V2_PREFIX + name));
    try {
      for (const name of names) {
        const doc = name === 'settings' ? next.settings : next.games[name];
        verifyWrite(name, JSON.stringify(doc));
      }
      // Re-read the entire replacement before old keys can be removed.
      for (const name of names) {
        const doc = name === 'settings' ? next.settings : next.games[name];
        const raw = backend.getItem(V2_PREFIX + name);
        if (raw !== JSON.stringify(doc) || !valid(name, decode(raw))) throw new Error('Save verification failed');
      }
    } catch (error) {
      for (const [name, raw] of before) {
        try {
          if (raw === null) backend.removeItem(V2_PREFIX + name);
          else backend.setItem(V2_PREFIX + name, raw);
        } catch {
          /* Original old keys remain available for retry. */
        }
      }
      throw error;
    }
    for (const name of names) {
      const text = JSON.stringify(name === 'settings' ? next.settings : next.games[name]);
      backup(name, previousGood.get(name), text);
      previousGood.set(name, text);
    }
  };
  try {
    const migrated = readLegacy(backend, now());
    bundle = migrated.bundle;
    let missing = false;
    for (const name of names) {
      const primary = backend.getItem(V2_PREFIX + name);
      let doc = decode(primary);
      if (!valid(name, doc)) {
        const recovered = decode(backend.getItem(V2_PREFIX + name + ':backup'));
        if (valid(name, recovered)) {
          doc = recovered;
          notify(`Recovered the ${name} save from its backup.`);
        } else {
          missing = true;
          if (primary !== null) {
            if (keepUnreadable(name, primary, backend.getItem(V2_PREFIX + name + ':backup')))
              notify(
                `The ${name} save could not be read, so a fresh one was started. The unreadable copy is kept and included when you export.`
              );
            else {
              readOnly.add(name);
              notify(
                `The ${name} save could not be read and could not be copied aside. It is left as it was; changes are kept only for this session.`
              );
            }
          }
          continue;
        }
      }
      replace(name, doc as Document);
      previousGood.set(name, JSON.stringify(doc));
    }
    // Fresh and legacy documents use the same validation and transaction path.
    if (!validBundle(bundle)) throw new Error('Invalid migrated save');
    for (const key of ['adcom', 'ages'] as GameKey[]) {
      const removed = trimGame(bundle.games[key], now());
      if (removed.length) notify(`Old ended events were removed from ${key} to fit the save limit.`);
      if (utf8Size(bundle.games[key]) > GAME_LIMIT) throw new Error('Protected save exceeds limit');
    }
    // A document that could not be copied aside must not be overwritten, so nothing is written or deleted yet.
    if ((missing || migrated.oldKeys.length) && !readOnly.size) {
      transaction(bundle);
      for (const key of migrated.oldKeys) backend.removeItem(key);
    }
  } catch {
    legacySession = true;
    notify(
      'Local saves could not be migrated or written. Your old saves are kept; this session will keep working and migration will retry on your next visit.'
    );
  }
  function persist(name: Name) {
    const doc = document(name);
    doc.updatedAt = now();
    if (name !== 'settings') {
      const game = doc as GameDocument;
      const removed = trimGame(game, now());
      if (removed.length) notify(`Old ended events were removed from ${name} to fit the save limit.`);
      if (utf8Size(game) > GAME_LIMIT) {
        notify(`The ${name} save exceeds its size limit. Current play is kept for this session; export your save.`);
        return;
      }
    }
    if (!valid(name, doc)) {
      notify('A save contains invalid data and was kept only for this session.');
      return;
    }
    if (readOnly.has(name)) return;
    try {
      if (legacySession) {
        writeLegacySession(backend, bundle);
        return;
      }
      const text = JSON.stringify(doc);
      verifyWrite(name, text);
      backup(name, previousGood.get(name), text);
      previousGood.set(name, text);
    } catch {
      try {
        const old = previousGood.get(name);
        if (old) backend.setItem(V2_PREFIX + name, old);
      } catch {
        /* Session still usable. */
      }
      notify('Local storage could not save your latest changes. They remain available in this session; export your save.');
    }
  }
  const api: TrackerStorage = {
    settings: () => structuredClone(bundle.settings),
    game: (key) => structuredClone(bundle.games[key]),
    scope: (key, end) => structuredClone(end === null ? bundle.games[key].motherland : (bundle.games[key].events[end] ?? freshScope())),
    updateSettings(change) {
      const next = structuredClone(bundle.settings);
      change(next);
      bundle.settings = next;
      persist('settings');
    },
    updateGame(key, change) {
      const next = structuredClone(bundle.games[key]);
      change(next);
      bundle.games[key] = next;
      persist(key);
    },
    updateScope(key, end, change) {
      api.updateGame(key, (game) => {
        const scope = end === null ? game.motherland : (game.events[end] ?? freshScope());
        change(scope);
        scope.form = normalizeForm(scope.form);
        if (!validScope(scope)) throw new Error('Invalid scope save');
        if (end === null) game.motherland = scope;
        else game.events[end] = scope;
      });
    },
    resetScope(key, end) {
      api.updateGame(key, (game) => {
        if (end === null) game.motherland = freshScope();
        else delete game.events[end];
      });
    },
    resetAll() {
      bundle = fresh();
      previousGood.clear();
      try {
        for (const key of allKeys(backend)) if (key.startsWith(V2_PREFIX) || (legacySession && oldTrackerKey(key))) backend.removeItem(key);
        transaction(bundle);
        legacySession = false;
        readOnly.clear();
      } catch {
        notify('Local storage could not reset every saved document. Reload before continuing on another device.');
      }
    },
    notices: () => [...messages],
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    exportSave: () => {
      const copies = unreadableCopies();
      return JSON.stringify({ ...bundle, exportedAt: now(), ...(Object.keys(copies).length ? { unreadableCopies: copies } : {}) }, null, 2);
    },
    inspectImport(raw) {
      if (new TextEncoder().encode(raw).length > 8 * GAME_LIMIT) throw new Error('Save file is too large.');
      const parsed = decode(raw);
      if (!validBundle(parsed)) throw new Error('This is not a valid tracker v2 save.');
      return parsed;
    },
    importSave(raw) {
      const next = api.inspectImport(raw);
      for (const key of ['adcom', 'ages'] as GameKey[]) {
        next.games[key].updatedAt = now();
        const removed = trimGame(next.games[key], now());
        if (removed.length) notify(`Old ended events were removed from ${key} to fit the save limit.`);
        if (utf8Size(next.games[key]) > GAME_LIMIT) throw new Error('A game save exceeds the size limit without removable ended events.');
      }
      next.settings.updatedAt = now();
      transaction(next);
      bundle = next;
      legacySession = false;
      readOnly.clear();
      for (const key of allKeys(backend).filter(oldTrackerKey)) backend.removeItem(key);
    }
  };
  return api;
}

/** Keep even the browser storage handle (which may throw) inside this module. */
export function browserTrackerStorage(): TrackerStorage {
  try {
    return createTrackerStorage(window.localStorage);
  } catch {
    const denied = () => {
      throw new Error('Storage denied');
    };
    return createTrackerStorage({ length: 0, key: () => null, getItem: denied, setItem: denied, removeItem: denied });
  }
}
