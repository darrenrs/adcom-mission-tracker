import { expect, test, type Page } from '@playwright/test';
const own = '?title=adcom&mode=evergreen&rank=2&mission=M0004';
const custom = '?title=adcom&mode=evergreen&rank=2&view=production&tab=objective';
test('keeps the basic mission calculator unchanged until advanced options are opened', async ({ page }) => {
  await page.goto(own);
  const calc = page.getByRole('region', { name: 'Calculator' });
  await expect(calc.getByRole('tab')).toHaveText(['Generators', 'Researchers', 'Trades']);
  await expect(calc.getByLabel('# of Farmers')).toBeVisible();
  await expect(calc.getByLabel('Objective', { exact: true })).toHaveCount(0);
  await expect(calc.getByLabel('Step 1 duration', { exact: true })).toHaveCount(0);
  await expect(calc.getByText('For power users', { exact: true })).toBeVisible();
  await calc.getByLabel('# of Farmers').fill('25');
  await calc.getByRole('button', { name: 'Calculate', exact: true }).click();
  await expect(calc.getByRole('status')).toContainText('ETA:');
  await expect(calc.getByRole('radio', { name: 'Online' })).toBeEnabled();
  await calc.getByText('For power users', { exact: true }).click();
  await expect(calc.getByLabel('Step 1 duration', { exact: true })).toBeVisible();
  // The Planner's steps decide play style and purchases, so the ordinary options are switched off and say why.
  await expect(calc.getByRole('radio', { name: 'Online' })).toBeDisabled();
  await expect(calc.getByRole('checkbox', { name: 'Auto-buy deepest generator' })).toBeDisabled();
  await expect(calc.getByTestId('planner-options-note')).toBeVisible();
  // One answer at a time: the ordinary ETA steps aside while the Planner is open, and comes back untouched.
  await expect(calc.getByText(/^ETA:/)).toHaveCount(0);
  await expect(calc.getByRole('button', { name: 'Calculate', exact: true })).toHaveCount(0);
  await calc.getByRole('button', { name: 'Run plan', exact: true }).click();
  await expect(calc.getByRole('status', { name: 'Planner result' })).toContainText(/Target (reached|not reached)/);
  await calc.getByText('For power users', { exact: true }).click();
  await expect(calc.getByText(/^ETA:/)).toBeVisible();
  await expect(calc.getByText('Inputs have changed since this calculation.')).toHaveCount(0);
  await expect(calc.getByRole('button', { name: 'Calculate', exact: true })).toBeVisible();
  await page.reload();
  await expect(calc.getByLabel('Step 1 duration', { exact: true })).toHaveCount(0);
});
/** Picks an objective in the searchable list by its id. */
async function pickObjective(page: Page, id: string) {
  await page.getByRole('combobox', { name: 'Objective', exact: true }).click();
  await page.locator(`[role="option"][data-objective-id="${id}"]`).click();
}
test('custom resource, generator and comrade objectives share counts and remember the target', async ({ page }) => {
  await page.goto(own);
  await page.getByLabel('# of Farmers').fill('12');
  await page.goto(custom);
  await expect(page.getByRole('tab', { name: 'Custom Objective' })).toHaveAttribute('aria-selected', 'true');
  const choices = page.getByRole('combobox', { name: 'Objective', exact: true });
  await choices.click();
  const options = await page.getByRole('option').allTextContents();
  expect(options.some((value) => /Science|Gold/.test(value))).toBe(false);
  await pickObjective(page, 'farmer');
  await page.getByLabel('Target amount', { exact: true }).fill('25');
  const calc = page.getByRole('region', { name: 'Calculator' });
  await expect(calc.getByLabel('# of Farmers')).toHaveValue('12');
  await pickObjective(page, 'potato');
  await expect(calc.getByLabel('# of Farmers')).toHaveValue('12');
  await pickObjective(page, 'comrade');
  await page.getByLabel('Target amount', { exact: true }).fill('200');
  await calc.getByLabel('# of Comrades', { exact: true }).fill('50');
  await calc.getByRole('button', { name: 'Calculate', exact: true }).click();
  await expect(calc.getByRole('status')).toContainText('ETA:');
  await page.reload();
  await expect(choices).toHaveValue(/Comrade/i);
  await expect(page.getByLabel('Target amount', { exact: true })).toHaveValue('200');
  await expect(calc.getByLabel('# of Comrades', { exact: true })).toHaveValue('50');
});
test('the target amount explains itself and takes both number forms', async ({ page }) => {
  await page.goto(custom);
  await page.getByRole('button', { name: 'Help: Target amount' }).click();
  await expect(page.getByText('Enter any positive number (e.g., 12.34 AA or 1.234e16).')).toBeVisible();
  await page.keyboard.press('Escape');
  const target = page.getByLabel('Target amount', { exact: true });
  await expect(page.getByRole('region', { name: 'Calculator' })).toHaveCount(0);
  for (const [typed, shown] of [
    ['12.34 AA', '12.34 AA'],
    ['1.234e16', '12.34 AA']
  ] as const) {
    await target.fill(typed);
    await target.blur();
    await expect(target).toHaveValue(shown);
    await expect(page.getByRole('region', { name: 'Calculator' })).toBeVisible();
  }
});
test('runs saved offline-buy-offline steps inline and spends the real costs', async ({ page }, testInfo) => {
  await page.goto(own);
  const calc = page.getByRole('region', { name: 'Calculator' });
  await calc.getByLabel('# of Farmers').fill('10');
  await calc.getByLabel('# of Potatoes').fill('1000');
  await calc.getByLabel('# of Comrades', { exact: true }).fill('100');
  await calc.getByText('For power users', { exact: true }).click();
  await calc.getByLabel('Step 1 duration', { exact: true }).fill('30m');
  await calc.getByLabel('Step 1 action', { exact: true }).selectOption('count');
  await calc.getByLabel('Step 1 generator', { exact: true }).selectOption('0');
  await calc.getByLabel('Step 1 buy up to', { exact: true }).fill('25');
  await calc.getByRole('button', { name: 'Add step' }).click();
  await calc.getByLabel('Step 2 duration', { exact: true }).fill('1h');
  await calc.getByRole('button', { name: 'Run plan', exact: true }).click();
  const result = calc.getByRole('status', { name: 'Planner result' });
  await expect(result).toContainText('Bought 15 Farmers');
  await expect(result).toContainText('Target reached after 30m');
  await result.getByText('End counts', { exact: true }).first().click();
  await expect(result).toContainText('850');
  await expect(calc.getByLabel('# of Farmers')).toHaveValue('10');
  await page.screenshot({ path: testInfo.outputPath('planner-steps.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await page.reload();
  await calc.getByText('For power users', { exact: true }).click();
  await expect(calc.getByLabel('Step 1 duration', { exact: true })).toHaveValue('30m');
  await expect(calc.getByLabel('Step 2 duration', { exact: true })).toHaveValue('1h');
});
test('finds and shows a constrained split in a Custom Objective calculator', async ({ page }, testInfo) => {
  await page.goto(custom);
  await pickObjective(page, 'comrade');
  await page.getByLabel('Target amount', { exact: true }).fill('100000');
  const calc = page.getByRole('region', { name: 'Calculator' });
  await calc.getByText('For power users', { exact: true }).click();
  await calc.getByText('Find best split', { exact: true }).click();
  await calc.getByLabel('Total time', { exact: true }).fill('2h');
  await calc.getByLabel('Number of log-ins', { exact: true }).fill('2');
  await calc.getByLabel('Best split action', { exact: true }).selectOption('nothing');
  await calc.getByRole('button', { name: 'Find best plan' }).click();
  const result = calc.getByRole('status', { name: 'Best split result' });
  await expect(result).toContainText('Best plan found');
  await expect(result).toContainText('Step 2:');
  await page.screenshot({ path: testInfo.outputPath('custom-best-split.png'), fullPage: true });
  await calc.getByLabel('Number of log-ins', { exact: true }).fill('5');
  await calc.getByRole('button', { name: 'Find best plan' }).click();
  await expect(result).toContainText('at least 30 minutes');
});

test('stops at a comrade amount and includes only the opted-in welcome-back bonus', async ({ page }) => {
  await page.goto(custom);
  await pickObjective(page, 'comrade');
  await page.getByLabel('Target amount', { exact: true }).fill('2700');
  const calc = page.getByRole('region', { name: 'Calculator' });
  await calc.getByText('For power users', { exact: true }).click();
  await calc.getByLabel('Step 1 stop', { exact: true }).selectOption('target');
  await calc.getByLabel('Step 1 target', { exact: true }).selectOption('comrades');
  await calc.getByLabel('Step 1 amount', { exact: true }).fill('2700');
  await calc.getByRole('checkbox', { name: 'Watch the welcome-back ad at this log-in', exact: true }).check();
  await calc.getByRole('button', { name: 'Run plan', exact: true }).click();
  const result = calc.getByRole('status', { name: 'Planner result' });
  await expect(result).toContainText('Target reached after 30m');
  await expect(result).toContainText('Welcome-back bonus: 900');
});

test('every plan time says how it was read, with 8:30 as hours and minutes', async ({ page }) => {
  await page.goto(own);
  const calc = page.getByRole('region', { name: 'Calculator' });
  await calc.getByText('For power users', { exact: true }).click();
  const box = calc.getByLabel('Step 1 duration', { exact: true });
  const read = calc.getByRole('group', { name: 'Step 1' }).getByTestId('duration-read');
  for (const [typed, shown] of [
    ['8:30', '= 8 hours 30 minutes'],
    ['1d 2h 15m', '= 1 day 2 hours 15 minutes'],
    ['0:05:30', '= 5 minutes 30 seconds'],
    ['8', '= 8 minutes'],
    ['', 'Use 8h 30m or 8:30 (hours:minutes)'],
    ['soon', 'Use 8h 30m or 8:30 (hours:minutes)']
  ] as const) {
    await box.fill(typed);
    await expect(read).toHaveText(shown);
  }
  await expect(box).toHaveAttribute('aria-invalid', 'true');
  await calc.getByRole('button', { name: 'Run plan', exact: true }).click();
  await expect(calc.getByRole('status', { name: 'Planner result' })).toContainText('Use a time such as 8h 30m or 8:30');
  await box.fill('8:30');
  await calc.getByRole('button', { name: 'Run plan', exact: true }).click();
  await expect(calc.getByRole('status', { name: 'Planner result' })).toContainText('Step 1: 8h 30m 00s');
});

test('step controls keep their places whichever options are chosen', async ({ page }) => {
  await page.goto(own);
  const calc = page.getByRole('region', { name: 'Calculator' });
  await calc.getByText('For power users', { exact: true }).click();
  await calc.getByRole('button', { name: 'Add step' }).click();
  const at = async (label: string) => {
    const box = (await calc.getByLabel(label, { exact: true }).boundingBox())!;
    return { x: Math.round(box.x), width: Math.round(box.width) };
  };
  const before = await at('Step 1 action');
  await calc.getByLabel('Step 1 stop', { exact: true }).selectOption('target');
  await calc.getByLabel('Step 1 action', { exact: true }).selectOption('count');
  expect(await at('Step 1 action')).toEqual(before);
  expect(await at('Step 2 action')).toEqual(before);
  // Numbers share one column and the things they count share the next.
  expect((await at('Step 1 amount')).x).toBe((await at('Step 1 buy up to')).x);
  expect((await at('Step 1 target')).x).toBe((await at('Step 1 generator')).x);
  expect((await at('Step 1 amount')).x).toBe((await at('Step 2 duration')).x);
  await calc.getByRole('button', { name: 'Remove step 2' }).click();
  await expect(calc.getByRole('group', { name: 'Step 2' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});
