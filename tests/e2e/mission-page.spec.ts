import { expect, test, type Page } from '@playwright/test';

// Motherland, so the data does not depend on which event is live.
const SCRIPTED = '?title=adcom&mode=evergreen&rank=3&mission=M0010'; // Collect Science (3): sc_m03, 24 science and 2 Ringo Ringlet
const RANDOM_UPCOMING = '?title=adcom&mode=evergreen&rank=6&mission=M0041'; // Collect Cards (20): a Wood capsule, not yet current
const UPGRADE = '?title=adcom&mode=evergreen&rank=2&mission=M0005'; // Upgrade Cards (1)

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

test('a random capsule reward reads its name, and an upcoming mission says Upcoming', async ({ page }) => {
  await page.goto(RANDOM_UPCOMING);
  await expect(page.getByTestId('reward-capsule')).toHaveText('Wood Capsule');
  await expect(page.getByText('Rank 6 · Upcoming')).toBeVisible();
  await expect(page.getByText(/Locked until|Random/)).toHaveCount(0);
});

test('a scripted reward lists what it holds, and a researcher opens its popup', async ({ page }) => {
  await page.goto(SCRIPTED);
  const rewards = page.getByRole('list', { name: 'Rewards' });
  await expect(rewards.locator('[data-reward="science"]')).toHaveText('24x Science');
  await expect(page.getByText(/Scripted/)).toHaveCount(0);
  // The researcher shows its own portrait, not the generic card icon.
  const ringo = rewards.getByRole('button', { name: '2x Ringo Ringlet: details' });
  await expect(ringo.locator('img')).toHaveAttribute('src', /RS0001\.png/);
  await ringo.click();
  const popup = page.getByRole('dialog', { name: 'Ringo Ringlet details' });
  await expect(popup).toContainText('Unlocks at Rank 1');
  await expect(popup).toContainText('First guaranteed');
});

test('Upgrade Cards has no calculator, and says so', async ({ page }) => {
  await page.goto(UPGRADE);
  await expect(page.getByText('There is no calculator for this kind of mission.')).toBeVisible();
});
