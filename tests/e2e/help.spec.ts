import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const helpFolder = fileURLToPath(new URL('../../client/src/content/help/', import.meta.url));
const pendingTopics = readdirSync(helpFolder).filter(
  (name) => name.endsWith('.md') && readFileSync(helpFolder + name, 'utf8').includes('OWNER_HELP_PLACEHOLDER')
).length;
import { expect, test } from '@playwright/test';
test('renders the Markdown Help scaffold with topic anchors at every width', async ({ page }, testInfo) => {
  await page.goto('?title=adcom&mode=evergreen&view=help');
  await expect(page.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
  const index = page.getByRole('navigation', { name: 'Help topics' });
  await expect(index.getByRole('link')).toHaveCount(16);
  await expect(page.locator('[data-help-placeholder="true"]')).toHaveCount(pendingTopics);
  await expect(page.getByText('OWNER_HELP_PLACEHOLDER: owner to write.', { exact: true })).toHaveCount(pendingTopics);
  await index.getByRole('link', { name: 'Custom Objective', exact: true }).click();
  await expect(page).toHaveURL(/#help-custom-objective$/);
  const section = page.locator('#help-custom-objective');
  await expect(section.getByRole('heading', { name: 'Custom Objective', exact: true })).toBeVisible();
  if (pendingTopics)
    await expect(page.locator('[data-help-placeholder="true"]').first().locator('blockquote')).toHaveCSS('border-style', 'dashed');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('help-placeholder.png'), fullPage: true });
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

test('More help opens the Help page at the topic', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&view=missions');
  await page.getByRole('button', { name: 'Help: Missions' }).click();
  await page.getByTestId('more-help').click();
  await expect(page).toHaveURL(/view=help.*topic=missions|topic=missions.*view=help/);
  await expect(page.locator('#help-missions')).toBeInViewport();
});
