import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const helpFolder = fileURLToPath(new URL('../../client/src/content/help/', import.meta.url));
const finishedTopics = readdirSync(helpFolder).filter(
  (name) => name.endsWith('.md') && !readFileSync(helpFolder + name, 'utf8').includes('OWNER_HELP_PLACEHOLDER')
);
import { expect, test } from '@playwright/test';
test('shows only finished Help topics, and Coming soon while there are none', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&view=help');
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
  await expect(page.getByText('OWNER_HELP_PLACEHOLDER')).toHaveCount(0);
  await expect(page.getByTestId('help-coming-soon')).toHaveCount(finishedTopics.length ? 0 : 1);
  await expect(page.locator('section[id^="help-"]')).toHaveCount(finishedTopics.length);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});
test('opens Help from Settings without changing the primary tab list', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&rank=2');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page).toHaveURL(/view=help/);
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
});

test('Help is its own page: no banner, no current tab, and a Back link', async ({ page }) => {
  await page.goto('?title=adcom&mode=lte&view=missions');
  await expect(page.getByTestId('page-banner')).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page).toHaveURL(/view=help/);
  await expect(page.getByTestId('page-banner')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).toHaveURL(/view=missions/);
  await expect(page.getByTestId('page-banner')).toBeVisible();
});

test('Back goes to Game View when Help was opened directly', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&view=help');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page).not.toHaveURL(/view=help/);
  await expect(page.getByRole('navigation', { name: 'Main' }).locator('[aria-current="page"]')).toHaveText('Game View');
});

test('More help opens the Help page with the topic in the URL', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&view=missions');
  await page.getByRole('button', { name: 'Help: Missions' }).click();
  await page.getByTestId('more-help').click();
  await expect(page).toHaveURL(/view=help.*topic=missions|topic=missions.*view=help/);
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
});
