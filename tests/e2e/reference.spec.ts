import { expect, test, type Page } from '@playwright/test';

// Motherland, so the data does not depend on which event is live.
const REFERENCE = '?title=adcom&mode=evergreen&view=reference';
const PREFIX = 'adcom-mission-tracker:';

const sections = (page: Page) => page.getByRole('tablist', { name: 'Reference sections' });

test('Reference has the four provisional sub-tabs, with timers and airdrops on Overview', async ({ page }) => {
  await page.goto(REFERENCE);
  await expect(sections(page).getByRole('tab')).toHaveText(['Overview', 'Airdrops', 'Capsules', 'Scripted']);
  const timers = page.getByRole('region', { name: 'Timers' });
  await expect(timers.getByText('Free warp cooldown', { exact: true })).toBeVisible();
  await expect(timers.getByText('Time between free capsules', { exact: true })).toBeVisible();
  await expect(page.getByText(/Max stacked frees/)).toHaveCount(0);
  await expect(timers.getByText('Airdrop cycle cooldown', { exact: true })).toBeVisible();
  await expect(timers.getByText('Ad cycle cooldown', { exact: true })).toBeVisible();
  await expect(page.getByText(/30m warp cooldown|Frees stack|Time between frees|Primary cycle|First airdrops/)).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Airdrop cycles' })).toHaveCount(0);
  // A table: icon, name, ad (a tick or blank) and weight as a percentage only.
  const table = page.getByRole('table', { name: 'Airdrop types' });
  await expect(table.getByRole('columnheader')).toHaveText(['Icon', 'Name', 'Ad', 'Weight']);
  const rows = table.locator('tbody tr');
  await expect(rows).toHaveCount(6);
  await expect(rows.first().locator('td').last()).toHaveText(/^\d+(\.\d+)?%$/);
  expect(await rows.first().locator('td').first().locator('img').count()).toBeGreaterThan(1);
  expect(await table.getByLabel('Ad airdrop').count()).toBeGreaterThan(0);
  expect(await table.getByLabel('Ad airdrop').count()).toBeLessThan(6);
  // Dropped by the owner.
  await expect(page.getByText(/Balance Last Updated|Golden Airdrop|Packs/)).toHaveCount(0);
});

test('the Airdrops tab uses the comrades icon and the calculator clock format', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=airdrops`);
  const tab = sections(page).getByRole('tab', { name: 'Airdrops' });
  await expect(tab.locator('img')).toHaveAttribute('src', /comrade\.png/);
  await expect(tab.locator('img')).not.toHaveAttribute('src', /gold/);
  // Resource and comrade airdrops are times in the calculator's format, such as "1h 30m 5s".
  await expect(page.locator('table tbody tr').first().locator('td').nth(1)).toHaveText(/^(\d+d )?(\d+h )?(\d+m )?\d+s$/);
});

test('the airdrop table covers every rank and marks the current one', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=airdrops`);
  const rows = page.locator('table tbody tr');
  // Airdrops never start before rank 2, so rank 1 has no row and nothing is highlighted at rank 1.
  await expect(rows).toHaveCount(186);
  await expect(rows.first().locator('td').first()).toHaveText('2');
  await expect(page.locator('table tbody tr[aria-current="true"]')).toHaveCount(0);
  await page.goto(`${REFERENCE}&tab=airdrops&rank=3`);
  await expect(page.locator('table tbody tr[aria-current="true"]')).toContainText(/^3/);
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
  const amountTop = await science.getByText(/^\d+$/).evaluate((node) => node.getBoundingClientRect().top);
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
  // The rarity sits under the name in muted text, and the name block is centred.
  await expect(ringo.getByTestId('scripted-rarity')).toHaveText(/\S/);
  await expect(ringo.getByTestId('scripted-rarity')).toHaveClass(/text-muted/);
  // The portrait at the generator panel's automator size, and "· Rank 2" centred on its label's line.
  expect((await ringo.locator('img').first().boundingBox())!.height).toBe(80);
  // The game's description sits under the rarity, and rarity and description are left-aligned.
  await expect(ringo.getByTestId('scripted-description')).toHaveText(/\S/);
  await expect(ringo.getByTestId('scripted-description')).toHaveClass(/text-muted/);
  for (const id of ['scripted-rarity', 'scripted-description']) {
    expect(await ringo.getByTestId(id).evaluate((node) => getComputedStyle(node.parentElement!).textAlign), id).toBe('left');
  }
  const source = ringo.getByRole('listitem').first();
  const label = (await source.getByText('Own Farmers (25)').boundingBox())!;
  const rank = (await source.getByText('· Rank 2').boundingBox())!;
  // On a narrow screen the rank may wrap under the label, since the description widens the researcher column.
  if (rank.y < label.y + label.height - 2) {
    expect(Math.abs(label.y + label.height / 2 - (rank.y + rank.height / 2))).toBeLessThan(2);
  }
});

test('the free capsule cycle explains itself in a help tip and gives the stack size', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=capsules`);
  const section = page.getByRole('region', { name: 'Free capsule cycle' });
  await expect(section.getByText(/The free capsules come in this order/)).toHaveCount(0);
  await expect(section.getByTestId('free-stack')).toHaveText(/^You can stack up to [\d,.]+ free capsules at once( \([\d,.]+ with .+\.\))?\.?$/);
  await section.getByRole('button', { name: 'Help: Free capsule cycle' }).click();
  await expect(page.getByRole('dialog').getByText(
    'Free capsules appear in this order and then loop around to the beginning. The first free capsule is always a scripted capsule and is not listed here.'
  )).toBeVisible();
});

test('the free capsule cycle spans the page with each place numbered', async ({ page }) => {
  await page.goto(`${REFERENCE}&tab=capsules`);
  const cycle = page.getByRole('list', { name: 'Free capsule cycle' });
  await expect(cycle.getByTestId('cycle-index').first()).toHaveText('1');
  const count = await cycle.getByRole('listitem').count();
  await expect(cycle.getByTestId('cycle-index').last()).toHaveText(String(count));
  // As wide as the capsule table's box, which is the page's width.
  const table = (await page.locator('table').first().locator('..').boundingBox())!;
  const section = (await page.getByRole('region', { name: 'Free capsule cycle' }).boundingBox())!;
  expect(Math.abs(section.width - table.width)).toBeLessThan(4);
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
