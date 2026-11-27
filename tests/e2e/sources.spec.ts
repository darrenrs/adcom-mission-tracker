import { expect, test, type Page } from '@playwright/test';

// Motherland rank 6, so the data does not depend on which event is live: "Collect Cards (20)" and
// "Collect Science (125)" list where cards and science come from instead of a calculator (owner, 9 November).
const COLLECT_CARDS = '?title=adcom&mode=evergreen&rank=6&mission=M0041';
const COLLECT_SCIENCE = '?title=adcom&mode=evergreen&rank=6&mission=M0036';
const PREFIX = 'adcom-mission-tracker:';

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  (page as Page & { errors?: string[] }).errors = errors;
});

test.afterEach(async ({ page }) => {
  expect((page as Page & { errors?: string[] }).errors).toEqual([]);
});

const item = (page: Page, group: string, id: string) => page.locator(`[data-source-group="${group}"] [data-source-item="${id}"]`);

test('Collect Cards lists each source at the current rank, with no calculator and no estimate', async ({ page }) => {
  await page.goto(COLLECT_CARDS);
  const hub = page.getByRole('region', { name: 'Where cards come from' });
  await expect(hub).toBeVisible();
  await expect(page.getByRole('region', { name: 'Calculator' })).toHaveCount(0);
  await expect(hub.getByText('At Rank 6.')).toBeVisible();
  await expect(hub.getByText(/ETA/)).toHaveCount(0);

  // Wood holds 8 × 0.6 = 4 cards at rank 6; eight other missions of the rank give one.
  await expect(item(page, 'missions', 'wood')).toContainText('8 missions');
  await expect(item(page, 'missions', 'wood')).toContainText('32x');
  await expect(item(page, 'missions', 'wood')).toContainText('4x each');
  await expect(item(page, 'missions', 'total')).toBeVisible();
  // Reaching rank 7 gives the scripted sc_r06: 3 + 10 + 5 + 1 cards.
  await expect(item(page, 'rankup', 'sc_r06')).toContainText('Reaching Rank 7');
  await expect(item(page, 'rankup', 'sc_r06')).toContainText('19x');
  await expect(item(page, 'free', 'wood')).toContainText('4x');
  await expect(item(page, 'free', 'wood')).toContainText(/of \d+ in the cycle/);
  await expect(page.getByText('One every 4h, up to 2 waiting')).toBeVisible();
  await expect(item(page, 'specops', 'operation')).toBeVisible();
  await expect(item(page, 'premium', 'iron')).toBeVisible();
  // Airdrops and ads give no cards.
  await expect(page.locator('[data-source-group="airdrops"], [data-source-group="ads"]')).toHaveCount(0);
});

test('capsule amounts include the boost cards, and typed progress is kept', async ({ page }) => {
  // RS0086 (Wood cards) at level 8 gives +54.25%: 8 × 0.6 × 1.5425 = 7.4, so 7 cards.
  await page.addInitScript((prefix) => {
    if (!sessionStorage.getItem('seeded')) {
      const form = { Counts: {}, Trades: { Resource: {}, TotalComrades: 1 }, ResearcherLevels: { RS0086: 8 } };
      localStorage.setItem(`${prefix}main-FormValues`, JSON.stringify(form));
      sessionStorage.setItem('seeded', '1');
    }
  }, PREFIX);
  await page.goto(COLLECT_CARDS);
  await expect(item(page, 'free', 'wood')).toContainText('7x');

  const progress = page.getByRole('textbox', { name: 'Mission progress' });
  await progress.fill('5');
  await expect(page.getByTestId('sources-progress')).toHaveText('of 20 · 15 to go');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Mission progress' })).toHaveValue('5');
});

test('Collect Science adds the science airdrops, and science amounts are ranges', async ({ page }) => {
  await page.goto(COLLECT_SCIENCE);
  await expect(page.getByRole('region', { name: 'Where Science comes from' })).toBeVisible();
  // Wood holds 45–55 × 0.6 science at rank 6.
  await expect(item(page, 'missions', 'wood')).toContainText('27–33 each');
  await expect(item(page, 'rankup', 'sc_r06')).toContainText('133');
  await expect(item(page, 'rankup', 'sc_r06')).not.toContainText('133x');
  await expect(page.locator('[data-source-group="airdrops"] [data-source-item^="airdrop-"]')).toHaveCount(2);
  await expect(item(page, 'airdrops', 'rank-airdrop')).toContainText('10');
  await expect(item(page, 'airdrops', 'rank-airdrop')).not.toContainText('x');
  // Epic and Supreme free capsules hold no science, and Motherland has no science ad.
  await expect(item(page, 'free', 'epic')).toHaveCount(0);
  await expect(page.locator('[data-source-group="ads"]')).toHaveCount(0);
});

test('the source hub never scrolls sideways', async ({ page }) => {
  await page.goto(COLLECT_SCIENCE);
  await expect(page.getByRole('region', { name: 'Where Science comes from' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('Collect Cards and Collect Science capsules carry the calculator badge and open the sources', async ({ page }) => {
  await page.goto('?title=adcom&mode=evergreen&view=missions&rank=6');
  const cards = page.getByRole('button', { name: 'Reward and sources for Collect Cards (20)' });
  const science = page.getByRole('button', { name: 'Reward and sources for Collect Science (125)' });
  await expect(cards.locator('.lucide-calculator')).toHaveCount(1);
  await expect(science.locator('.lucide-calculator')).toHaveCount(1);
  // Upgrade Cards still has neither.
  await page.goto('?title=adcom&mode=evergreen&view=missions&rank=2');
  await expect(page.getByRole('button', { name: /^Reward for Upgrade Cards/ }).locator('.lucide-calculator')).toHaveCount(0);
  await page.goto('?title=adcom&mode=evergreen&view=missions&rank=6');
  await science.click();
  await expect(page.getByRole('region', { name: 'Where Science comes from' })).toBeVisible();
});
