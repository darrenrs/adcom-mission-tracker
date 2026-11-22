import { emptyFormValues, type FormValues } from '@/engine/model';
export type GameKey = 'adcom' | 'ages';
export type Theme = 'system' | 'light' | 'dark' | 'ingame';
export interface CalculatorPreferences {
  mode: 'online' | 'offline';
  autobuy: boolean;
  comradesOnly: boolean;
}
export interface SavedResult {
  finish: number;
  calculatedAt: number;
  fingerprint: string;
  seconds: number;
  low: number | null;
  high: number | null;
}
export interface ScopeSave {
  completed: string[];
  completionTimes: Record<string, number>;
  form: FormValues;
  missionProgress: Record<string, number>;
  activeIndustry: string | null;
  etas: Record<string, number>;
  calculator: CalculatorPreferences;
  cycleEnds: Record<string, number>;
  results: Record<string, SavedResult>;
  plans: Record<string, unknown>;
}
export interface SettingsDocument {
  schemaVersion: 2;
  updatedAt: number;
  theme: Theme;
  howToUseVisible: boolean;
  playerId: string;
  activeTitle: GameKey;
  completedVisible: Record<GameKey, boolean>;
}
export interface GameDocument {
  schemaVersion: 2;
  updatedAt: number;
  currentMode: 'main' | 'event';
  rank: number;
  abGroups: string[];
  motherland: ScopeSave;
  events: Record<string, ScopeSave>;
  premiumRushes: Record<string, boolean>;
}
export interface SaveBundle {
  schemaVersion: 2;
  exportedAt: number;
  settings: SettingsDocument;
  games: Record<GameKey, GameDocument>;
}
export const freshScope = (): ScopeSave => ({
  completed: [],
  completionTimes: {},
  form: emptyFormValues(),
  missionProgress: {},
  activeIndustry: null,
  etas: {},
  calculator: { mode: 'online', autobuy: false, comradesOnly: false },
  cycleEnds: {},
  results: {},
  plans: {}
});
export const freshSettings = (now: number): SettingsDocument => ({
  schemaVersion: 2,
  updatedAt: now,
  theme: 'system',
  howToUseVisible: true,
  playerId: '',
  activeTitle: 'adcom',
  completedVisible: { adcom: true, ages: true }
});
export const freshGame = (now: number): GameDocument => ({
  schemaVersion: 2,
  updatedAt: now,
  currentMode: 'main',
  rank: 1,
  abGroups: [],
  motherland: freshScope(),
  events: {},
  premiumRushes: {}
});
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const stamp = (x: unknown): x is number => finite(x) && x >= 0 && x <= 8.64e15;
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');
const record = (x: unknown, valid: (value: unknown) => boolean): boolean =>
  object(x) && Object.entries(x).every(([k, v]) => !['__proto__', 'constructor', 'prototype'].includes(k) && valid(v));
export function safeJsonValue(x: unknown, depth = 0): boolean {
  if (depth > 30) return false;
  if (x === null || typeof x === 'string' || typeof x === 'boolean') return true;
  if (typeof x === 'number') return Number.isFinite(x);
  if (Array.isArray(x)) return x.every((v) => safeJsonValue(v, depth + 1));
  return record(x, (v) => safeJsonValue(v, depth + 1));
}
export function validForm(x: unknown): x is FormValues {
  if (!object(x) || !safeJsonValue(x) || !object(x.Trades)) return false;
  return (
    object(x.Config) &&
    record(x.ResearcherLevels, (v) => finite(v) && v >= 0) &&
    record(x.Counts, (v) => record(v, finite)) &&
    finite(x.Trades.TotalComrades) &&
    x.Trades.TotalComrades >= 0 &&
    record(
      x.Trades.Resource,
      (v) =>
        object(v) &&
        typeof v.NextCost === 'string' &&
        finite(v.Count) &&
        finite(v.ComradesPerTrade) &&
        finite(v.TotalComrades) &&
        typeof v.IsInvalid === 'boolean'
    )
  );
}
function validResult(x: unknown): boolean {
  return (
    object(x) &&
    stamp(x.finish) &&
    stamp(x.calculatedAt) &&
    typeof x.fingerprint === 'string' &&
    finite(x.seconds) &&
    x.seconds >= 0 &&
    (x.low === null || (finite(x.low) && x.low >= 0)) &&
    (x.high === null || (finite(x.high) && x.high >= 0))
  );
}
export function validScope(x: unknown): x is ScopeSave {
  if (!object(x) || !safeJsonValue(x) || !object(x.calculator)) return false;
  return (
    strings(x.completed) &&
    new Set(x.completed).size === x.completed.length &&
    record(x.completionTimes, stamp) &&
    validForm(x.form) &&
    record(x.missionProgress, finite) &&
    (x.activeIndustry === null || typeof x.activeIndustry === 'string') &&
    record(x.etas, stamp) &&
    ['online', 'offline'].includes(String(x.calculator.mode)) &&
    typeof x.calculator.autobuy === 'boolean' &&
    typeof x.calculator.comradesOnly === 'boolean' &&
    record(x.cycleEnds, stamp) &&
    record(x.results, validResult) &&
    object(x.plans)
  );
}
export function validSettings(x: unknown): x is SettingsDocument {
  return (
    object(x) &&
    safeJsonValue(x) &&
    x.schemaVersion === 2 &&
    stamp(x.updatedAt) &&
    ['system', 'light', 'dark', 'ingame'].includes(String(x.theme)) &&
    typeof x.howToUseVisible === 'boolean' &&
    typeof x.playerId === 'string' &&
    ['adcom', 'ages'].includes(String(x.activeTitle)) &&
    object(x.completedVisible) &&
    typeof x.completedVisible.adcom === 'boolean' &&
    typeof x.completedVisible.ages === 'boolean'
  );
}
export function validGame(x: unknown): x is GameDocument {
  return (
    object(x) &&
    safeJsonValue(x) &&
    x.schemaVersion === 2 &&
    stamp(x.updatedAt) &&
    ['main', 'event'].includes(String(x.currentMode)) &&
    finite(x.rank) &&
    Number.isInteger(x.rank) &&
    x.rank >= 1 &&
    strings(x.abGroups) &&
    validScope(x.motherland) &&
    record(x.events, validScope) &&
    Object.keys(x.events as object).every((k) => /^\d+$/.test(k) && stamp(Number(k))) &&
    record(x.premiumRushes, (v) => typeof v === 'boolean')
  );
}
export function validBundle(x: unknown): x is SaveBundle {
  return (
    object(x) &&
    x.schemaVersion === 2 &&
    stamp(x.exportedAt) &&
    validSettings(x.settings) &&
    object(x.games) &&
    validGame(x.games.adcom) &&
    validGame(x.games.ages) &&
    safeJsonValue(x)
  );
}
export const utf8Size = (x: unknown): number => new TextEncoder().encode(JSON.stringify(x)).length;
