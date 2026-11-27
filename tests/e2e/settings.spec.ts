import { expect, test } from '@playwright/test';

test('Settings says the leaderboard is not available with the dev stub', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Leaderboard: Not available')).toBeVisible();
});

test('Settings says the leaderboard is connected, with the event count', async ({ page }) => {
  const start = Date.now() + 400 * 86_400_000;
  await page.route('**/api/leaderboard/events', (route) =>
    route.fulfill({
      json: {
        events: [{ guid: '88888888-8888-8888-8888-888888888888', theme: 'zzapionly', start: new Date(start).toISOString(), end: new Date(start + 4 * 86_400_000).toISOString(), status: 'active', live: false, players: 0, divisionSize: 25 }],
        unavailable: false
      }
    })
  );
  await page.goto('?title=adcom&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Leaderboard: Connected, 1 event')).toBeVisible();
});

test('Settings says Ages does not use the leaderboard', async ({ page }) => {
  await page.goto('?title=ages&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('Leaderboard: Not used in this game')).toBeVisible();
});

test('Settings sections run Help, Theme, Save Management, About, Debug', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText(['Help', 'Theme', 'Save Management', 'About', 'Debug']);
  const exportButton = sheet.getByRole('button', { name: 'Export save' });
  await expect(exportButton).toBeVisible();
  // Read both boxes in one call so the sheet's slide-in cannot move one between the reads.
  const [exportBox, importBox] = await page.evaluate(() =>
    [...document.querySelectorAll('[role="dialog"] button, [role="dialog"] label')]
      .filter((el) => ['Export save', 'Import save'].includes(el.textContent?.trim() ?? ''))
      .map((el) => el.getBoundingClientRect().toJSON() as { y: number; height: number })
  );
  expect(Math.abs(exportBox!.y - importBox!.y)).toBeLessThan(4);
  const resets = sheet.getByTestId('reset-row').getByRole('button');
  await expect(resets).toHaveCount(2);
  const helpBox = await sheet.getByRole('button', { name: 'Help', exact: true }).boundingBox();
  expect(exportBox!.height).toBeGreaterThanOrEqual(helpBox!.height - 1);
});

test('Debug shows the title, leaderboard, RevRush and build', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  const debug = page.getByRole('dialog').locator('section', { has: page.getByRole('heading', { name: 'Debug' }) });
  await expect(debug.getByText(/^Title: 6bf5@/)).toBeVisible();
  await expect(debug.getByText(/^RevRush: /)).toBeVisible();
  await expect(debug.getByText(/^Build: /)).toBeVisible();
  await page.goto('?title=ages&mode=evergreen');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('RevRush: Not used in this game')).toBeVisible();
});

test("the favicon is the current game's own icon", async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/6bf5\/icon\.png$/);
  await page.goto('?title=ages&mode=evergreen');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /\/dc4bb\/icon\.png$/);
});
