import { expect, test } from '@playwright/test';
const mission = '?title=adcom&mode=evergreen&rank=2&mission=M0004';
const calc = (page: import('@playwright/test').Page) => page.getByRole('region', { name: 'Calculator' });
async function productive(page: import('@playwright/test').Page) {
  await page.goto(mission);
  const c = calc(page);
  await c.getByRole('tab', { name: 'Researchers', exact: true }).click();
  await c.getByRole('textbox', { name: /^Level of Ringo Ringlet/ }).fill('1');
  await c.getByRole('tab', { name: 'Generators', exact: true }).click();
  await c.getByLabel('# of Farmers').fill('10');
  await c.getByLabel('# of Comrades', { exact: true }).fill('1000');
  return c;
}
test('automatically calculates only the visible mission and restores its finish time', async ({ page }, info) => {
  const c = await productive(page);
  await expect(c.getByRole('status')).toContainText('Finishes at');
  await expect(c.getByRole('status')).toContainText('Calculated');
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!).motherland.results);
  expect(Object.keys(before)).toEqual(['M0004']);
  // Two countdown ticks must not submit another calculation.
  await page.waitForTimeout(1300);
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!).motherland.results.M0004.calculatedAt)
  ).toBe(before.M0004.calculatedAt);
  await page.reload();
  await expect(calc(page).getByRole('status')).toContainText('Finishes at');
  await expect(calc(page).getByLabel('# of Farmers')).toHaveValue('10');
  await calc(page).getByLabel('# of Farmers').fill('lots');
  await expect(calc(page).getByRole('status')).toContainText('Inputs have changed');
  expect(
    await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!).motherland.results))
  ).toEqual(['M0004']);
  await page.screenshot({ path: info.outputPath('saved-result.png'), fullPage: true });
});
test('remembers options and keeps the typed stocks rather than projecting them', async ({ page }) => {
  const c = await productive(page);
  await c.getByText('Offline', { exact: true }).click();
  await page.reload();
  await expect(calc(page).getByRole('radio', { name: 'Offline', exact: true })).toBeChecked();
  await expect(calc(page).getByLabel('# of Farmers')).toHaveValue('10');
  await expect(calc(page).getByRole('button', { name: 'Import Counts' })).toHaveCount(0);
});
test('a stored cycle end counts down across reload and clears after it passes', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('timing-seed')) return;
    localStorage.setItem(
      'main-FormValues',
      JSON.stringify({
        ResearcherLevels: { PropagandaBoost: 1, RS0001: 1, RS0008: 1 },
        Counts: { potato: { farmer: 10, coldstorage: 1 } },
        Trades: { TotalComrades: 1, Resource: {} }
      })
    );
    sessionStorage.setItem('timing-seed', '1');
  });
  await page.goto(mission);
  const field = calc(page)
    .getByRole('textbox', { name: /^Time left on/ })
    .last();
  await expect(field).toBeVisible();
  // A generator's timer reads minutes:seconds, unlike the Planner, and the field says so.
  await field.fill('1:30');
  await expect(calc(page).getByTestId('time-left-read')).toHaveText('= 1 minute 30 seconds');
  await field.fill('2m');
  await expect(calc(page).getByTestId('time-left-read')).toHaveCount(0);
  await field.press('Tab');
  const key = await page.evaluate(
    () => Object.keys(JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!).motherland.cycleEnds)[0]
  );
  expect(key).toBeTruthy();
  await page.reload();
  await expect(
    calc(page)
      .getByRole('textbox', { name: /^Time left on/ })
      .last()
  ).not.toHaveValue('');
  const reopened = calc(page)
    .getByRole('textbox', { name: /^Time left on/ })
    .last();
  await reopened.fill('bad');
  await reopened.press('Tab');
  await expect(reopened).toHaveAttribute('aria-invalid', 'true');
  await page.waitForTimeout(1100);
  await expect(reopened).toHaveValue('bad');
  await page.evaluate((id) => {
    const key = 'adcom-mission-tracker:v2:adcom';
    const game = JSON.parse(localStorage.getItem(key)!);
    game.motherland.cycleEnds[id!] = Date.now() - 1;
    localStorage.setItem(key, JSON.stringify(game));
  }, key!);
  await page.reload();
  await expect(
    calc(page)
      .getByRole('textbox', { name: /^Time left on/ })
      .last()
  ).toHaveValue('');
});
test('completing the mission removes its saved result and ETA', async ({ page }) => {
  const c = await productive(page);
  await expect(c.getByRole('status')).toContainText('Finishes at');
  await page.goto('?title=adcom&mode=evergreen&rank=2&view=missions');
  await page.getByRole('button', { name: /^Complete mission: Own Farmers/ }).click();
  const timing = await page.evaluate(() => {
    const scope = JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom')!).motherland;
    return { eta: scope.etas.M0004, result: scope.results.M0004 };
  });
  expect(timing).toEqual({ eta: undefined, result: undefined });
});
