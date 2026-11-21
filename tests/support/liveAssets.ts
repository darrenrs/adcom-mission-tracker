// Live balance checks are intentionally separate from frozen regression fixtures.
import fs from 'node:fs';
import path from 'node:path';
import type { TitleKey } from '@/domain/titles';
import type { GameBalance, LteScheduleData } from '@/domain/types';
export const ASSETS = process.env.ADCOM_ASSETS_DATA ?? path.resolve(import.meta.dirname, '../../../adcom-assets/data');
export const TITLE_IDS = { adcom: '6bf5', ages: 'dc4bb' };
export const TITLE_KEYS: TitleKey[] = ['adcom', 'ages'];
export const assetsAvailable = TITLE_KEYS.every(key => fs.existsSync(path.join(ASSETS, TITLE_IDS[key], 'balance_manifest.json')));
const readJson = <T>(file: string): T => JSON.parse(fs.readFileSync(file, 'utf8')) as T;

/** Every balance of a title by balance id (`evergreen` plus each event), as the API serves them. */
export function loadBalances(title: TitleKey): Record<string, GameBalance> {
  const base = path.join(ASSETS, TITLE_IDS[title]);
  const manifest = readJson<{ balances: { balanceId: string; assetBalanceId: string }[] }>(
    path.join(base, 'balance_manifest.json')
  );
  const balances: Record<string, GameBalance> = {};
  for (const { balanceId, assetBalanceId } of manifest.balances) {
    if (balanceId === 'common') continue;
    const file = path.join(base, assetBalanceId, 'balance.json');
    if (fs.existsSync(file)) balances[balanceId] = readJson<GameBalance>(file);
  }
  return balances;
}

/** The schedule, which the API serves as `LTESchedule`. */
export function loadSchedule(title: TitleKey): LteScheduleData {
  return readJson<LteScheduleData>(path.join(ASSETS, TITLE_IDS[title], 'schedule.json'));
}

/** The `common` balance (avatars and store data), which the API serves next to the event balances. */
export function loadCommon(title: TitleKey): Record<string, unknown> {
  return readJson<Record<string, unknown>>(path.join(ASSETS, TITLE_IDS[title], 'common.json'));
}

/** The title's English text, base64 encoded like the API's. */
export function loadLocalizationBase64(title: TitleKey): string {
  const text = fs.readFileSync(path.join(ASSETS, TITLE_IDS[title], 'localization.txt'));
  return text.toString('base64');
}

