import { expect, test, type Page } from '@playwright/test';

// Motherland, so the data does not depend on which event is live.
const REFERENCE = '?title=adcom&mode=evergreen&view=reference';
const PREFIX = 'adcom-mission-tracker:';

const sections = (page: Page) => page.getByRole('tablist', { name: 'Reference sections' });

test('Reference has the four provisional sub-tabs, with timers and airdrops on Overview', async ({ page }) => {
  await page.goto(REFERENCE);
  await expect(sections(page).getByRole('tab')).toHaveText(['Overview', 'Airdrops', 'Capsules', 'Scripted']);
  await expect(page.getByText('Time between frees')).toBeVisible();
  await expect(page.getByText('Frees stack')).toBeVisible();
  const types = page.getByRole('list', { name: 'Airdrop types' }).getByRole('listitem');
  await expect(types).toHaveCount(6);
  await expect(types.first()).toContainText('% weight');
  await expect(page.getByText('Primary cycle')).toBeVisible();
  // Dropped by the owner.
  await expect(page.getByText(/Balance Last Updated|Golden Airdrop|Packs/)).toHaveCount(0);
});

test('the airdrop table covers every rank and marks the current one', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=airdrops`);
  const rows = page.locator('table tbody tr');
  await expect(rows).toHaveCount(187);
  await expect(page.locator('table tbody tr[aria-current="true"]')).toContainText(/^1/);
});

test('the capsule table lists every count with its chance, and follows the rank and the boost cards', async ({ page }) => {
  // Gamgrimm (RS0087, Stone cards) and Fred De Stone Tyson (RS0089, Stone science) at level 8.
  await page.addInitScript((prefix) => {
    const form = { Counts: {}, Trades: { Resource: {}, TotalComrades: 1 }, ResearcherLevels: { RS0087: 8, RS0089: 8 } };
    localStorage.setItem(`${prefix}main-FormValues`, JSON.stringify(form));
  }, PREFIX);
  await page.goto(`${REFERENCE}&tab=capsules`);
  await page.getByRole('combobox', { name: 'Rank' }).selectOption('186');

  // The owner's Stone at rank 186: 1,071–1,309 science, 185 researchers, at least 37 Rares.
  const stone = page.locator('tr[data-capsule="stone"]');
  await expect(stone.locator('td').first()).toHaveText('185');
  await expect(stone.locator('td[data-rarity="Rare"]')).toHaveText('37 (100%)');
  await expect(stone).toContainText('1,071–1,309');
  await expect(stone).toContainText('+38% cards');

  // The Gift: 72 cards and a 32% chance of a Supreme. Diamond's 432 cards (240 × 1.8) would expect 1.8 Supremes,
  // but no capsule holds more than one.
  await expect(page.locator('tr[data-capsule="present"] td[data-rarity="Supreme"]')).toHaveText('1 (32%)0 (68%)');
  await expect(page.locator('tr[data-capsule="diamond"] td[data-rarity="Supreme"]')).toHaveText('1 (100%)');
  await expect(page.getByRole('list', { name: 'Free capsule cycle' }).getByRole('listitem').first()).toBeVisible();
  await expect(page.getByRole('list', { name: 'Capsule boosts' })).toContainText('Gamgrimm');
});

test('scripted capsules show by capsule and by researcher', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=scripted`);
  const byCapsule = page.getByRole('table', { name: 'Scripted capsules by capsule' });
  const first = byCapsule.locator('tbody tr').first();
  await expect(first).toContainText('First Free Capsule');
  await expect(byCapsule).toContainText('Own Farmers (25)');
  // Rewards are tiles, a picture with the amount and name under it; no capsule name under the source.
  await expect(first.locator('td').first()).toHaveText('First Free Capsule');
  const science = first.locator('[data-reward="science"]');
  expect((await science.locator('img').boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const pictureBottom = await science.locator('img').evaluate((node) => node.getBoundingClientRect().bottom);
  const amountTop = await science.getByText(/^\d+x$/).evaluate((node) => node.getBoundingClientRect().top);
  expect(amountTop).toBeGreaterThanOrEqual(pictureBottom - 1);
  // A researcher tile opens the researcher popup.
  await byCapsule.locator('tbody tr').nth(1).getByRole('button', { name: /Ringo Ringlet: details$/ }).click();
  await expect(page.getByRole('dialog', { name: 'Ringo Ringlet details' })).toContainText('Unlocks at Rank 1');
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'By researcher' }).click();
  const byResearcher = page.getByRole('table', { name: 'Scripted capsules by researcher' });
  await expect(byResearcher.getByText('No guaranteed copies').first()).toBeVisible();
  const ringo = byResearcher.getByRole('row').filter({ hasText: 'Ringo Ringlet' });
  await expect(ringo).toContainText('Own Farmers (25)');
  // The portrait at the generator panel's automator size, and "· Rank 2" centred on its label's line.
  expect((await ringo.locator('img').first().boundingBox())!.height).toBe(80);
  const source = ringo.getByRole('listitem').first();
  const label = (await source.getByText('Own Farmers (25)').boundingBox())!;
  const rank = (await source.getByText('· Rank 2').boundingBox())!;
  expect(Math.abs(label.y + label.height / 2 - (rank.y + rank.height / 2))).toBeLessThan(2);
});

test('the free capsule cycle spans the page with each place numbered, and the airdrop cycles have their own box', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=capsules`);
  const cycle = page.getByRole('list', { name: 'Free capsule cycle' });
  await expect(cycle.getByTestId('cycle-index').first()).toHaveText('1');
  const count = await cycle.getByRole('listitem').count();
  await expect(cycle.getByTestId('cycle-index').last()).toHaveText(String(count));
  // As wide as the capsule table's box, which is the page's width.
  const table = (await page.locator('table').first().locator('..').boundingBox())!;
  const section = (await page.getByRole('region', { name: 'Free capsule cycle' }).boundingBox())!;
  expect(Math.abs(section.width - table.width)).toBeLessThan(4);

  await page.goto(REFERENCE);
  const cycles = page.getByRole('region', { name: 'Airdrop cycles' });
  await expect(cycles.getByText('Primary cycle')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Airdrops' }).getByText('Primary cycle')).toHaveCount(0);
});

test('never scrolls sideways at 360px: wide tables scroll inside their boxes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const tab of ['overview', 'airdrops', 'capsules', 'scripted']) {
    await page.goto(`${REFERENCE}&tab=${tab}`);
    await expect(sections(page).getByRole('tab', { selected: true })).toBeVisible();
    await expect(page.locator('main table, main dl').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), tab).toBeLessThanOrEqual(0);
  }
});
