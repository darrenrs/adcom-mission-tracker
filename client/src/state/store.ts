// The single source of tracker state. Domain modules hold the rules; this file wires them to storage.
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';
import { createAssetResolver, type AssetResolver } from '@/domain/assets';
import { loadGameData, readRuntimeConfig, type GameData, type RuntimeConfig } from '@/domain/gameData';
import type { GameTextContext } from '@/domain/gameText';
import { parseLocalization } from '@/domain/localization';
import {
  advanceLteToRank,
  applyAbGroups,
  applySave,
  clickMission,
  completeMissionsBefore,
  createBoard,
  nextAbGroups,
  normalizeAbGroups,
  serializeCompleted,
  type MissionBoard
} from '@/domain/missions';
import { TITLES, type TitleConfig } from '@/domain/titles';
import type { LteInfo, GameBalance, TrackerMode } from '@/domain/types';
import { entryAsLteInfo, reconcileEvents, scheduleEvents } from '@/domain/eventList';
import type { LeaderboardEvent } from '@/domain/leaderboard';
import { rankProgress } from '@/domain/missionView';
import { applyRushEffects, selectedRushEffects, rushEffectSignature, type RevRushEvent, type AppliedRushEffect } from '@/domain/revrush';
import type { Palette } from '@/domain/palette';
import { parseStartupParams, resolveStartup, type Startup } from '@/domain/urlParams';
import { type FormValues } from '@/engine/model';
import type { SaveBundle, ScopeSave, SavedResult } from '@/storage/documents';
import { browserTrackerStorage, type TrackerStorage } from '@/storage/storage';
import { finishInstant } from '@/features/calculator/timing';
import { showInUrl, startupSearch } from './navigation';

export type TitleKey = 'adcom' | 'ages';
/** `ingame` takes the page colours from the balance's palette (see domain/eventColours.ts). */
export type ThemeSetting = 'system' | 'light' | 'dark' | 'ingame';

export interface Settings {
  theme: ThemeSetting;
  completedVisible: boolean;
  howToUseVisible: boolean;
  /** The PlayFab ID the Leaderboard tab looks up, kept across events. */
  playerId: string;
}

/** Everything derived from one title, mode and event. Replaced as a whole when any of those change. */
export interface Session {
  title: TitleConfig;
  data: GameData;
  localization: Readonly<Record<string, string>>;
  startup: Startup;
  mode: TrackerMode;
  lteInfo: LteInfo | null;
  balance: GameBalance;
  text: GameTextContext;
  assets: AssetResolver;
  abGroups: string[];
  board: MissionBoard;
  completionTimes: Record<string, number>;
  etas: Record<string, number>;
  /** Progress typed for a mission, by mission id. Own missions read the entered amounts instead. */
  missionProgress: Record<string, number>;
  /** The industry open on Game View. */
  activeIndustry: string | null;
  /** The calculator's saved inputs for this scope. */
  form: FormValues;
  /** The theme colours of the balance on screen (evergreen for Motherland), or null when the data has none. */
  palette: Palette | null;
  saved: ScopeSave;
  rushes: RevRushEvent[];
  rushPremium: Record<string, boolean>;
  rushEffects: AppliedRushEffect[];
  rushSignature: string;
  rushFetchedAt: number;
  rushAvailable: boolean;
}

export type LeaderboardStatus = 'checking' | 'connected' | 'unavailable' | 'none';

export interface TrackerState {
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  storageNotices: string[];
  exportSave(): string;
  inspectImport(raw: string): SaveBundle;
  importSave(raw: string): void;
  updateSaved(change: (scope: ScopeSave) => void): void;
  session: Session | null;
  settings: Settings;
  /** Events from the leaderboard API: null until loaded, and always null for Ages, which has no leaderboard. */
  leaderboardEvents: LeaderboardEvent[] | null;
  /** Whether the leaderboard API answered: `none` for Ages, which has no leaderboard. */
  leaderboardStatus: LeaderboardStatus;
  boot(): Promise<void>;
  syncLocation(): void;
  clickMission(missionId: string): void;
  /** Completes every mission before the chosen upcoming one, and the chosen mission as well. */
  completeMissionsBefore(missionId: string): void;
  switchAbGroup(missionId: string): void;
  updateForm(change: (form: FormValues) => void): void;
  saveEta(missionId: string, seconds: number, details?: Omit<SavedResult, 'finish' | 'seconds'>): void;
  setMissionProgress(missionId: string, value: number): void;
  setActiveIndustry(industryId: string): void;
  advanceLte(rank: number): void;
  setTheme(theme: ThemeSetting): void;
  setCompletedVisible(visible: boolean): void;
  setHowToUseVisible(visible: boolean): void;
  setPlayerId(playerId: string): void;
  refreshRushes(): void;
  setRushPremium(id: string, purchased: boolean): void;
  resetMode(): void;
  resetAll(): void;
}

export interface TrackerDeps {
  storage: TrackerStorage;
  loadData(titleId: string): Promise<GameData>;
  runtime: RuntimeConfig;
  now(): number;
  search(): string;
  /** Puts the game and mode on show in the URL once they are decided. */
  showInUrl?(title: string, mode: string): void;
  /** The leaderboard API's events. Rejects when the server has no leaderboard set up. */
  loadLeaderboardEvents?(): Promise<LeaderboardEvent[]>;
  loadRevRushEvents?(title: TitleKey): Promise<RevRushEvent[]>;
}

/** A PlayFab ID as the game shows it. */
export const PLAYER_ID = /^[0-9A-F]{1,16}$/;

const EMPTY_BALANCE: GameBalance = { Missions: [] };

/** The URL decides the game, then the saved choice. */
function readTitle(storage: TrackerStorage, search: string): TitleConfig {
  const wanted = parseStartupParams(search).title ?? storage.settings().activeTitle;
  return wanted === 'ages' ? TITLES.ages : TITLES.adcom;
}

/** Null means Motherland; event end time identifies a persisted event. */
function scopeEnd(session: Pick<Session, 'mode' | 'lteInfo'>): string | null {
  return session.mode === 'lte' ? String(session.lteInfo?.EndTimeMillis ?? 0) : null;
}
function readSettings(storage: TrackerStorage, title: TitleConfig): Settings {
  const settings = storage.settings();
  return {
    theme: settings.theme,
    completedVisible: settings.completedVisible[title.key],
    howToUseVisible: settings.howToUseVisible,
    playerId: settings.playerId
  };
}

/** Events only the leaderboard API knows about, so a link to one opens it. */
function apiOnlyLtes(title: TitleConfig, data: GameData, events: readonly LeaderboardEvent[] | null): LteInfo[] {
  if (!events?.length) {
    return [];
  }
  return reconcileEvents(scheduleEvents(data.schedule, title.isAges), events, Object.keys(data.balances))
    .filter((entry) => !entry.schedule)
    .map(entryAsLteInfo);
}

interface RushFeed {
  events: RevRushEvent[];
  fetchedAt: number;
  available: boolean;
}
function buildSession(
  deps: TrackerDeps,
  title: TitleConfig,
  data: GameData,
  events: readonly LeaderboardEvent[] | null = null,
  rushFeed: RushFeed = { events: [], fetchedAt: 0, available: false }
): Session {
  const { storage } = deps;
  const savedGame = storage.game(title.key);
  const startup = resolveStartup({
    params: parseStartupParams(deps.search()),
    savedMode: savedGame.currentMode,
    savedRank: String(savedGame.rank),
    schedule: data.schedule,
    balances: data.balances,
    now: deps.now(),
    title,
    extraLtes: apiOnlyLtes(title, data, events)
  });

  for (const write of startup.writes) {
    storage.updateGame(title.key, (game) => {
      if (write.key === 'currentMode') game.currentMode = write.value === 'event' ? 'event' : 'main';
      if (write.key === 'rank') game.rank = Number(write.value);
    });
  }

  const mode = startup.mode;
  const lteInfo = startup.lteInfo;
  const baseBalance = ((mode === 'evergreen' ? data.balances['evergreen'] : startup.lteBalance) ?? EMPTY_BALANCE) as GameBalance;
  const localization = parseLocalization(data.localizationBase64);

  const abGroups = normalizeAbGroups(savedGame.abGroups, baseBalance);
  storage.updateGame(title.key, (game) => {
    game.abGroups = abGroups;
  });
  const saved = storage.scope(title.key, scopeEnd({ mode, lteInfo }));

  const board = createBoard(mode, baseBalance, abGroups, startup.evergreenRank);
  applySave(board, saved.completed.join(','));
  const rushEffects = scopedRushEffects(
    { mode, board, startup, lteInfo, rushes: rushFeed.events, rushPremium: savedGame.premiumRushes },
    deps.now()
  );
  const balance = applyRushEffects(baseBalance, rushEffects);

  const session: Session = {
    title,
    data,
    localization,
    startup,
    mode,
    lteInfo,
    balance,
    text: { balance, localization, title, mode },
    assets: createAssetResolver({
      assetBaseByTitleId: deps.runtime.assetBaseByTitleId,
      title,
      mode,
      balanceId: lteInfo?.BalanceId ?? null,
      themeId: lteInfo?.ThemeId ?? null,
      experiments: balance.Experiments ?? null,
      titleIds: deps.runtime.titleIds
    }),
    abGroups,
    board,
    completionTimes: {},
    etas: {},
    missionProgress: saved.missionProgress,
    palette: data.palettes?.[mode === 'evergreen' ? 'evergreen' : (lteInfo?.BalanceId ?? '')] ?? null,
    activeIndustry: saved.activeIndustry,
    form: saved.form,
    saved,
    rushes: rushFeed.events,
    rushPremium: savedGame.premiumRushes,
    rushEffects,
    rushSignature: rushEffectSignature(rushEffects),
    rushFetchedAt: rushFeed.fetchedAt,
    rushAvailable: rushFeed.available
  };

  session.completionTimes = saved.completionTimes;
  session.etas = saved.etas;
  return session;
}

function scopedRushEffects(
  session: Pick<Session, 'mode' | 'board' | 'startup' | 'lteInfo' | 'rushes' | 'rushPremium'>,
  now: number
): AppliedRushEffect[] {
  if (
    session.mode === 'lte' &&
    (session.startup.preview || !session.lteInfo || now < session.lteInfo.StartTimeMillis || now >= session.lteInfo.EndTimeMillis)
  )
    return [];
  return selectedRushEffects(session.rushes, session.mode, rankProgress(session.board).rank, session.rushPremium, now);
}
function refreshedRushSession(session: Session, now: number): Session {
  const effects = scopedRushEffects(session, now);
  const signature = rushEffectSignature(effects);
  if (signature === session.rushSignature) return session;
  const raw = ((session.mode === 'evergreen' ? session.data.balances['evergreen'] : session.startup.lteBalance) ??
    EMPTY_BALANCE) as GameBalance;
  const balance = applyRushEffects(raw, effects);
  return { ...session, balance, text: { ...session.text, balance }, rushEffects: effects, rushSignature: signature };
}

function cloneBoard(board: MissionBoard): MissionBoard {
  return {
    ...board,
    completed: [...board.completed],
    current: [...board.current],
    ranks: new Map([...board.ranks].map(([rank, missions]) => [rank, [...missions]])),
    otherRankMissionIds: [...board.otherRankMissionIds]
  };
}

export function createTrackerStore(deps: TrackerDeps): StoreApi<TrackerState> {
  const { storage } = deps;
  const loaded = new Map<string, Promise<GameData>>();
  let lastStartup = '';
  const rushFeeds = new Map<TitleKey, RushFeed>();
  const loadingRushes = new Set<TitleKey>();

  const dataFor = (title: TitleConfig) => {
    let pending = loaded.get(title.titleId);
    if (!pending) {
      pending = deps.loadData(title.titleId);
      loaded.set(title.titleId, pending);
    }
    return pending;
  };

  return createStore<TrackerState>((set, get) => {
    storage.subscribe(() => set({ storageNotices: storage.notices() }));
    // A `balance` session is a preview: its progress is temporary, as the banner says.
    const persist = (session: Session) => {
      const completed = new Set(session.board.completed.map((mission) => mission.Id));
      session.etas = Object.fromEntries(Object.entries(session.etas).filter(([id]) => !completed.has(id)));
      session.saved = {
        ...session.saved,
        results: Object.fromEntries(Object.entries(session.saved.results).filter(([id]) => !completed.has(id)))
      };
      if (session.startup.preview) return;
      storage.updateScope(session.title.key, scopeEnd(session), (saved) => {
        saved.completed = serializeCompleted(session.board).split(',').filter(Boolean);
        saved.completionTimes = session.completionTimes;
        saved.etas = session.etas;
        saved.results = session.saved.results;
      });
    };

    const startSession = (title: TitleConfig, data: GameData): Session => {
      const session = buildSession(deps, title, data, get().leaderboardEvents, rushFeeds.get(title.key));
      deps.showInUrl?.(title.key, session.mode);
      lastStartup = startupSearch(deps.search());
      return session;
    };

    const loadEvents = async (title: TitleConfig) => {
      let events: LeaderboardEvent[] = [];
      let status: LeaderboardStatus = 'unavailable';
      try {
        events = (await deps.loadLeaderboardEvents?.()) ?? [];
        status = deps.loadLeaderboardEvents ? 'connected' : 'unavailable';
      } catch {
        // No leaderboard: the schedule file still drives the calendar.
      }
      const session = get().session;
      if (session?.title.key !== title.key) {
        return;
      }
      set({ leaderboardEvents: events, leaderboardStatus: status });
      // A link to an event only the API knows about can only open now.
      if (events.length > 0 && parseStartupParams(deps.search()).at !== null) {
        set({ session: startSession(title, session.data) });
      }
    };

    const loadRushes = async (title: TitleConfig) => {
      // AdVenture Ages has no RevRushes, so the server is never asked.
      if (title.isAges || !deps.loadRevRushEvents || loadingRushes.has(title.key)) return;
      const cached = rushFeeds.get(title.key);
      if (cached && deps.now() - cached.fetchedAt < 600_000) return;
      loadingRushes.add(title.key);
      let events: RevRushEvent[] = [];
      let available = true;
      try {
        events = await deps.loadRevRushEvents(title.key);
      } catch {
        available = false;
      }
      const feed = { events, available, fetchedAt: deps.now() };
      rushFeeds.set(title.key, feed);
      loadingRushes.delete(title.key);
      const session = get().session;
      if (session?.title.key !== title.key) return;
      set({
        session: refreshedRushSession({ ...session, rushes: events, rushFetchedAt: feed.fetchedAt, rushAvailable: available }, deps.now())
      });
    };

    const updateSettings = (change: Partial<Settings>) => set({ settings: { ...get().settings, ...change } });

    const open = async (title: TitleConfig) => {
      set({ status: 'loading', error: null });
      try {
        storage.updateSettings((settings) => {
          settings.activeTitle = title.key;
        });
        const data = await dataFor(title);
        if (title.isAges) {
          set({ leaderboardEvents: null, leaderboardStatus: 'none' });
        } else if (get().leaderboardEvents === null) {
          set({ leaderboardStatus: 'checking' });
        }
        set({ status: 'ready', session: startSession(title, data), settings: readSettings(storage, title) });
        if (!title.isAges && get().leaderboardEvents === null) {
          void loadEvents(title);
        }
        void loadRushes(title);
      } catch (error) {
        loaded.delete(title.titleId);
        console.error(error);
        set({ status: 'error', error: error instanceof Error ? error.message : String(error) });
      }
    };

    return {
      status: 'loading',
      error: null,
      storageNotices: storage.notices(),
      exportSave: () => storage.exportSave(),
      inspectImport: (raw) => storage.inspectImport(raw),
      importSave(raw) {
        storage.importSave(raw);
        void open(readTitle(storage, deps.search()));
      },
      updateSaved(change) {
        const session = get().session;
        if (!session) return;
        const saved = structuredClone({
          ...session.saved,
          form: session.form,
          completed: serializeCompleted(session.board).split(',').filter(Boolean),
          completionTimes: session.completionTimes,
          missionProgress: session.missionProgress,
          activeIndustry: session.activeIndustry,
          etas: session.etas
        });
        change(saved);
        if (!session.startup.preview) storage.updateScope(session.title.key, scopeEnd(session), (scope) => Object.assign(scope, saved));
        set({ session: { ...session, saved } });
      },
      session: null,
      leaderboardEvents: null,
      leaderboardStatus: 'checking',
      settings: readSettings(storage, readTitle(storage, deps.search())),

      boot: () => open(readTitle(storage, deps.search())),

      syncLocation() {
        const session = get().session;
        if (!session || startupSearch(deps.search()) === lastStartup) {
          return;
        }
        const title = readTitle(storage, deps.search());
        if (title.key === session.title.key) {
          set({ session: startSession(title, session.data) });
        } else {
          void open(title);
        }
      },

      clickMission(missionId) {
        const session = get().session;
        if (!session) {
          return;
        }
        const board = cloneBoard(session.board);
        const result = clickMission(board, missionId);
        if (!result) {
          return;
        }

        const completionTimes = { ...session.completionTimes };
        if (result === 'completed') {
          completionTimes[missionId] = deps.now();
        } else {
          delete completionTimes[missionId];
        }

        const next = { ...session, board, completionTimes };
        persist(next);
        set({ session: next });
      },

      completeMissionsBefore(missionId) {
        const session = get().session;
        if (!session) {
          return;
        }
        const board = cloneBoard(session.board);
        const completed = completeMissionsBefore(board, missionId, true);
        const now = deps.now();
        const completionTimes = { ...session.completionTimes, ...Object.fromEntries(completed.map((m) => [m.Id, now])) };

        const next = { ...session, board, completionTimes };
        persist(next);
        set({ session: next });
      },

      updateForm(change) {
        const session = get().session;
        if (!session) {
          return;
        }
        const form = structuredClone(session.form);
        change(form);
        if (!session.startup.preview) {
          storage.updateScope(session.title.key, scopeEnd(session), (saved) => {
            saved.form = form;
          });
        }
        set({ session: { ...session, form } });
      },

      setMissionProgress(missionId, value) {
        const session = get().session;
        if (!session) {
          return;
        }
        const missionProgress = { ...session.missionProgress, [missionId]: value };
        if (!session.startup.preview) {
          storage.updateScope(session.title.key, scopeEnd(session), (saved) => {
            saved.missionProgress = missionProgress;
          });
        }
        set({ session: { ...session, missionProgress } });
      },

      setActiveIndustry(activeIndustry) {
        const session = get().session;
        if (!session) {
          return;
        }
        if (!session.startup.preview) {
          storage.updateScope(session.title.key, scopeEnd(session), (saved) => {
            saved.activeIndustry = activeIndustry;
          });
        }
        set({ session: { ...session, activeIndustry } });
      },

      saveEta(missionId, seconds, details) {
        const session = get().session;
        if (!session) return;
        const finish = finishInstant(details?.calculatedAt ?? deps.now(), seconds);
        const etas = { ...session.etas };
        const results = { ...session.saved.results };
        if (finish === null) {
          delete etas[missionId];
          delete results[missionId];
        } else {
          etas[missionId] = finish;
          if (details) results[missionId] = { ...details, finish, seconds };
        }
        if (!session.startup.preview)
          storage.updateScope(session.title.key, scopeEnd(session), (saved) => {
            saved.etas = etas;
            saved.results = results;
          });
        set({ session: { ...session, etas, saved: { ...session.saved, results } } });
      },

      switchAbGroup(missionId) {
        const session = get().session;
        const abGroups = session && nextAbGroups(session.balance, session.abGroups, missionId);
        if (!session || !abGroups) {
          return;
        }
        const board = cloneBoard(session.board);
        applyAbGroups(board, session.balance, abGroups);
        storage.updateGame(session.title.key, (game) => {
          game.abGroups = abGroups;
        });
        set({ session: { ...session, board, abGroups } });
      },

      advanceLte(rank) {
        const session = get().session;
        if (!session || session.mode !== 'lte') {
          return;
        }
        const board = cloneBoard(session.board);
        advanceLteToRank(board, rank);
        const newlyCompleted = board.completed.filter((mission) => !session.board.completed.some((old) => old.Id === mission.Id));
        const completedAt = deps.now();
        const completionTimes = {
          ...session.completionTimes,
          ...Object.fromEntries(newlyCompleted.map((mission) => [mission.Id, completedAt]))
        };
        const next = { ...session, board, completionTimes };
        persist(next);
        set({ session: next });
      },

      setTheme(theme) {
        storage.updateSettings((settings) => {
          settings.theme = theme;
        });
        updateSettings({ theme });
      },

      setCompletedVisible(completedVisible) {
        const title = get().session?.title ?? readTitle(storage, deps.search());
        storage.updateSettings((settings) => {
          settings.completedVisible[title.key] = completedVisible;
        });
        updateSettings({ completedVisible });
      },

      setPlayerId(playerId) {
        storage.updateSettings((settings) => {
          settings.playerId = playerId;
        });
        updateSettings({ playerId });
      },

      setHowToUseVisible(howToUseVisible) {
        storage.updateSettings((settings) => {
          settings.howToUseVisible = howToUseVisible;
        });
        updateSettings({ howToUseVisible });
      },

      refreshRushes() {
        const session = get().session;
        if (!session) return;
        const next = refreshedRushSession(session, deps.now());
        if (next !== session) set({ session: next });
        if (!session.rushFetchedAt || deps.now() - session.rushFetchedAt >= 600_000) void loadRushes(session.title);
      },
      setRushPremium(id, purchased) {
        const session = get().session;
        if (!session || !session.rushes.some((rush) => rush.id === id)) return;
        const rushPremium = { ...session.rushPremium, [id]: purchased };
        storage.updateGame(session.title.key, (game) => {
          game.premiumRushes = rushPremium;
        });
        set({ session: refreshedRushSession({ ...session, rushPremium }, deps.now()) });
      },

      resetMode() {
        const session = get().session;
        if (!session) {
          return;
        }
        const { title } = session;
        storage.resetScope(title.key, scopeEnd(session));
        set({ session: startSession(title, session.data) });
      },

      resetAll() {
        storage.resetAll();
        void open(readTitle(storage, deps.search()));
      }
    };
  });
}

function browserDeps(): TrackerDeps {
  return {
    storage: browserTrackerStorage(),
    loadData: (titleId) => loadGameData(titleId),
    runtime: readRuntimeConfig(window),
    now: () => Date.now(),
    search: () => window.location.search,
    showInUrl,
    loadRevRushEvents: async (title) => {
      const response = await fetch(`api/revrush/${title}`);
      if (!response.ok) throw new Error('RevRush unavailable');
      const body = (await response.json()) as { events?: RevRushEvent[]; unavailable?: boolean };
      if (body.unavailable) throw new Error('RevRush unavailable');
      return body.events ?? [];
    },
    loadLeaderboardEvents: async () => {
      const response = await fetch('api/leaderboard/events');
      if (!response.ok) {
        throw new Error(`Leaderboard events: ${response.status}`);
      }
      const body = (await response.json()) as { events?: LeaderboardEvent[]; unavailable?: boolean };
      if (body.unavailable) {
        throw new Error('Leaderboard events: unavailable');
      }
      return body.events ?? [];
    }
  };
}

let store: StoreApi<TrackerState> | null = null;

export function trackerStore(): StoreApi<TrackerState> {
  store ??= createTrackerStore(browserDeps());
  return store;
}

export function useTracker<T>(selector: (state: TrackerState) => T): T {
  return useStore(trackerStore(), selector);
}

/** For components that only render once the tracker has loaded. */
export function useSession(): Session {
  const session = useTracker((state) => state.session);
  if (!session) {
    throw new Error('useSession used before the tracker loaded');
  }
  return session;
}
