import { expect, test } from '@playwright/test';
import raw from '../fixtures/revrush/events.json' with { type: 'json' };
// @ts-expect-error Server parser is plain JavaScript.
import { parseRevRushEvents } from '../../server/revrush/parse.js';
import type { RevRushEvent } from '../../client/src/domain/revrush';
const events = parseRevRushEvents(raw) as RevRushEvent[];
const propaganda = events.find((event) => event.name === 'Propaganda Boost')!;
const current = (event: RevRushEvent): RevRushEvent => ({ ...event, start: Date.now() - 60_000, end: Date.now() + 3_600_000 });
test('applies free and purchased propaganda, and remembers the purchase', async ({ page }) => {
  const event = current(propaganda);
  await page.route('**/api/revrush/adcom', (route) => route.fulfill({ json: { events: [event] } }));
  await page.goto('?title=adcom&mode=evergreen&rank=6');
  const boost = page.getByRole('button', { name: 'Propaganda Boost', exact: true });
  await expect(boost).toHaveText('x3');
  const rush = page.getByTestId('rush-dates').locator('..');
  await expect(page.getByTestId('rush-dates')).toHaveText(/[AP]M \(.+ left\)$/);
  await expect(page.getByTestId('rush-dates')).not.toContainText('•');
  await expect(rush.getByRole('heading')).toBeVisible();
  await expect(page.getByText('Revolutionary Rush')).toHaveCount(0);
  await expect(page.getByText('Premium purchased')).toHaveCount(0);
  await expect(rush.getByText('Effects', { exact: true })).toHaveCount(0);
  const checkboxes = rush.getByRole('checkbox');
  const free = checkboxes.first();
  const premium = checkboxes.last();
  await expect(free).toBeChecked();
  await expect(free).toBeDisabled();
  await expect(premium).not.toBeChecked();
  await expect(rush.getByText(/\(Premium\)$/)).toBeVisible();
  await premium.check();
  await expect(boost).toHaveText('x4');
  await page.reload();
  await expect(boost).toHaveText('x4');
  await expect(page.getByTestId('rush-dates').locator('..').getByRole('checkbox').last()).toBeChecked();
});
test('shows one block per active RevRush', async ({ page }) => {
  const other = { ...current(propaganda), id: 'second-rush', name: 'Second Rush', titleKey: '' };
  await page.route('**/api/revrush/adcom', (route) => route.fulfill({ json: { events: [current(propaganda), other] } }));
  await page.goto('?title=adcom&mode=evergreen&rank=6');
  await expect(page.getByTestId('rush-dates')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Second Rush' })).toBeVisible();
});
test('says there are no RevRushes in Ages, and never asks the server for one', async ({ page }) => {
  const asked: string[] = [];
  await page.route('**/api/revrush/**', (route) => {
    asked.push(route.request().url());
    return route.fulfill({ json: { events: [] } });
  });
  await page.goto('?title=ages&mode=evergreen');
  await expect(page.getByText('There are no RevRushes in this game.')).toBeVisible();
  await page.waitForTimeout(500);
  expect(asked).toEqual([]);
});
test('has no custom propaganda multiplier: the rush value is the only one shown', async ({ page }) => {
  await page.route('**/api/revrush/adcom', (route) => route.fulfill({ json: { events: [current(propaganda)] } }));
  await page.goto('?title=adcom&mode=evergreen&rank=6&view=production&tab=researchers');
  await expect(page.getByRole('button', { name: /Propaganda Boost/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Custom propaganda multiplier' })).toHaveCount(0);
  await expect(page.getByTestId('propaganda-power')).toHaveText('x3');
});
test('shows upcoming windows and restores the balance when a window ends', async ({ page }, testInfo) => {
  await page.clock.install();
  const now = Date.now();
  const event = { ...propaganda, start: now + 60_000, end: now + 120_000 };
  await page.route('**/api/revrush/adcom', (route) => route.fulfill({ json: { events: [event] } }));
  await page.goto('?title=adcom&mode=evergreen&rank=6');
  const boost = page.getByRole('button', { name: 'Propaganda Boost', exact: true });
  await expect(page.getByText(/^Next RevRush starts in /)).toBeVisible();
  await expect(boost).toHaveText('x2');
  await page.clock.fastForward(61_000);
  await expect(boost).toHaveText('x3');
  await page.screenshot({ path: testInfo.outputPath('revrush-active.png'), fullPage: true });
  await page.clock.fastForward(61_000);
  await expect(boost).toHaveText('x2');
  await expect(page.getByText('No active or upcoming RevRush')).toBeVisible();
});
