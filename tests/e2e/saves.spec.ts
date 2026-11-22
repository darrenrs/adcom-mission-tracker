import { expect, test } from '@playwright/test';
import fixture from '../fixtures/saves/legacy.json' with { type: 'json' };
const prefix = 'adcom-mission-tracker:v2:';
async function settings(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true })).toBeVisible();
}
test('migration writes complete v2 documents before leaving no old keys', async ({ page }) => {
  await page.addInitScript((data) => {
    if (!sessionStorage.getItem('seeded-v1')) {
      for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value);
      sessionStorage.setItem('seeded-v1', '1');
    }
  }, fixture);
  await page.goto('?title=adcom&mode=evergreen&view=missions');
  await expect(page.getByRole('button', { name: /^Rank 12,/ })).toBeVisible();
  const saved = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  expect(Object.keys(saved).filter((k) => k.startsWith('adcom-mission-tracker:') && !k.startsWith('adcom-mission-tracker:v2:'))).toEqual(
    []
  );
  for (const key of Object.keys(fixture).filter((k) => !['PlayerId', 'playerId', 'gng-save'].includes(k)))
    expect(saved[key]).toBeUndefined();
  expect(saved['gng-save']).toBe('OTHER');
  // PlayerId and playerId stay for now (owner, 21 November 2026).
  expect(saved['PlayerId']).toBe('ABC123');
  expect(saved['playerId']).toBe('KEEP');
  expect(JSON.parse(saved[prefix + 'ages']!).motherland.completed).toEqual(['A1']);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Rank 12,/ })).toBeVisible();
});
test('export and import preview preserve both games and require inline confirmation', async ({ page }, info) => {
  await page.goto('?title=adcom&mode=evergreen&rank=5');
  await settings(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export save' }).click();
  const file = await download;
  const path = info.outputPath('export.json');
  await file.saveAs(path);
  await page.getByLabel('Import save file').setInputFiles(path);
  await expect(page.getByText('Save ready to import')).toBeVisible();
  await expect(page.getByText('AdVenture Communist: Rank 5, 0 saved events')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel import' }).click();
  await expect(page.getByRole('button', { name: 'Replace saves' })).toHaveCount(0);
  await page.getByLabel('Import save file').setInputFiles({
    name: 'again.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      await page.evaluate(() =>
        JSON.stringify({
          schemaVersion: 2,
          exportedAt: Date.now(),
          settings: JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:settings')!),
          games: {
            adcom: JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!),
            ages: JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:ages')!)
          }
        })
      )
    )
  });
  await page.getByRole('button', { name: 'Replace saves' }).click();
  await expect(page.getByText('Save imported.')).toBeVisible();
  await page.screenshot({ path: info.outputPath('save-controls.png'), fullPage: true });
});
test('rejects malformed imports and reports corrupt-save recovery', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen');
  await settings(page);
  await page.getByLabel('Import save file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByText('This file is not a valid tracker v2 save.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const key = 'adcom-mission-tracker:v2:settings';
    localStorage.setItem(key + ':backup', localStorage.getItem(key)!);
    localStorage.setItem(key, 'broken');
  });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Recovered the settings save');
});
