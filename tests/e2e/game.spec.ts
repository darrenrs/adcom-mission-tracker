import { expect, test, type Page } from '@playwright/test';

const OPEN = '?title=adcom&mode=evergreen&rank=2';

const generators = (page: Page) => page.getByRole('list', { name: 'Generators' });
const stocks = (page: Page) => page.getByRole('region', { name: 'Stocks' });
const resourcesBox = (page: Page) => page.getByRole('list', { name: 'Industries' });
const PROGRESS_NOTE = /simulate running it \(values do not actually change\)/;

/** Raises Ringo Ringlet's card, the Farmers automator, through the card popover. */
async function raiseFarmersCard(page: Page, times = 1) {
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('button', { name: /Show card$/ }).click();
  for (let i = 0; i < times; i++) {
    await page.getByRole('button', { name: 'Raise level' }).click();
  }
  await page.keyboard.press('Escape');
}

async function openGame(page: Page) {
  await page.goto(OPEN);
  await expect(page.getByRole('list', { name: 'Current missions' })).toBeVisible();
}

test('is the default tab with comrades, science and gold boxes', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Game View', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(stocks(page).getByRole('textbox')).toHaveCount(3);
  await expect(page.getByText('RevRush schedule unavailable')).toBeVisible();
});

test('saves comrades and science, in plain numbers or game notation', async ({ page }) => {
  await openGame(page);
  const comrades = stocks(page).getByRole('textbox').first();
  const science = stocks(page).getByRole('textbox').nth(1);
  await comrades.fill('21.15 M');
  await science.fill('307');
  await science.press('ArrowUp');
  await expect(science).toHaveValue('310');

  await page.reload();
  await expect(comrades).toHaveValue('21.15 M');
  await expect(science).toHaveValue('310');
});

test('completes a mission from its requirement and opens the calculator from its capsule', async ({ page }) => {
  await openGame(page);
  const cards = page.getByRole('list', { name: 'Current missions' }).getByRole('listitem');
  const first = cards.first().getByRole('button', { name: /^Complete mission/ });
  const label = (await first.textContent()) ?? '';
  await first.click();
  await expect(page.getByRole('button', { name: label })).toHaveCount(0);

  await cards.first().getByRole('button', { name: /^Reward/ }).click();
  await expect(page).toHaveURL(/mission=/);
});

test('shows each goal once, on the progress bar', async ({ page }) => {
  await openGame(page);
  const own = page.getByRole('listitem').filter({ hasText: 'Own Farmers' }).first();
  await expect(own.locator('[aria-hidden]', { hasText: 'Own Farmers' })).toHaveText('Own Farmers');
  await expect(own.getByRole('button', { name: /^Edit progress/ })).toContainText('0 /');
});

test('links an Own mission to its generator, in both directions', async ({ page }) => {
  await openGame(page);
  const own = page.getByRole('listitem').filter({ hasText: 'Own Farmers' }).first();
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });

  await farmers.getByRole('textbox', { name: 'number of Farmers' }).fill('7');
  await expect(own.getByRole('button', { name: /^Edit progress/ })).toContainText('7 /');

  await own.getByRole('button', { name: /^Edit progress/ }).click();
  await own.getByRole('textbox').fill('9');
  await own.getByRole('textbox').blur();
  await expect(farmers.getByRole('textbox', { name: 'number of Farmers' })).toHaveValue('9');
});

test('keeps typed progress per mission across a reload', async ({ page }) => {
  await page.goto('?title=adcom&mode=lte');
  const card = page.getByRole('list', { name: 'Current missions' }).getByRole('listitem').first();
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: /^Edit progress/ }).click();
  await card.getByRole('textbox').fill('1');
  await card.getByRole('textbox').blur();
  await expect(card.getByRole('button', { name: /^Edit progress/ })).toContainText('1 /');

  await page.reload();
  await expect(card.getByRole('button', { name: /^Edit progress/ })).toContainText('1 /');
});

test('typed mission progress may be negative, but generator counts may not', async ({ page }) => {
  await page.goto('?title=adcom&mode=lte');
  const typed = page
    .getByRole('list', { name: 'Current missions' })
    .getByRole('listitem')
    .filter({ hasNot: page.getByText(/^Own /) })
    .first();
  await typed.getByRole('button', { name: /^Edit progress/ }).click();
  await typed.getByRole('textbox').fill('-50');
  await expect(typed.getByRole('textbox')).not.toHaveAttribute('aria-invalid', 'true');
  await typed.getByRole('textbox').blur();
  await expect(typed.getByRole('button', { name: /^Edit progress/ })).toContainText('-50 /');

  const count = page.getByRole('list', { name: 'Generators' }).getByRole('textbox').first();
  await count.fill('-5');
  await expect(count).toHaveAttribute('aria-invalid', 'true');
});

test('switches industry, edits its amount, and remembers the choice', async ({ page }) => {
  await openGame(page);
  await page.getByRole('button', { name: 'Show Land' }).click();
  await expect(generators(page).getByRole('textbox', { name: 'number of Roads' })).toBeVisible();

  const amount = page.getByRole('textbox', { name: 'Land amount' });
  await amount.fill('5 K');
  await amount.blur();
  await expect(amount).toHaveValue('5,000');

  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Land amount' })).toHaveValue('5,000');
});

test('has propaganda on by default and shares it with the calculator', async ({ page }) => {
  await openGame(page);
  const boost = page.getByRole('button', { name: 'Propaganda Boost' });
  await expect(boost).toHaveAttribute('aria-pressed', 'true');
  await expect(boost).toHaveText('x2');
  await boost.click();
  await expect(boost).toHaveAttribute('aria-pressed', 'false');
  await expect(boost).toHaveText('Boost');

  await page.reload();
  await expect(boost).toHaveAttribute('aria-pressed', 'false');
});

test('the generator name box, with an (i) after the name, opens and closes the details', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await expect(farmers.getByText('BUY')).toHaveCount(0);
  // No separate details button: the name box is the toggle.
  await expect(farmers.getByRole('button', { name: 'Farmers details' })).toHaveCount(0);
  const toggle = farmers.getByRole('button', { name: 'Farmers - Tier 1 details' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle.locator('svg')).toHaveCount(1);
  const text = (await toggle.getByText('Farmers - Tier 1').boundingBox())!;
  const icon = (await toggle.locator('svg').boundingBox())!;
  expect(icon.x).toBeGreaterThanOrEqual(text.x + text.width - 1);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(farmers.getByRole('heading', { name: 'Costs' })).toBeVisible();
  await toggle.click();
  await expect(farmers.getByRole('heading', { name: 'Costs' })).toHaveCount(0);
});

test('titles each generator with its tier, the resource maker first', async ({ page }) => {
  await openGame(page);
  const rows = generators(page).getByRole('listitem');
  await expect(rows.first()).toContainText('Farmers - Tier 1');
  await expect(rows.nth(1)).toContainText('- Tier 2');
  await expect(rows.nth(2)).toContainText('- Tier 3');
});

test('the card popover shows the card and changes the level in place', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  const card = farmers.getByRole('button', { name: /level 0\. Show card$/ });
  await card.click();
  const popover = page.getByRole('dialog');
  await expect(popover).toContainText('Ringo Ringlet');
  // The level reads "Level x / y" (owner, 21 November).
  await expect(popover.getByTestId('card-level')).toHaveText(/^Level 0 \/ \d+$/);
  await expect(popover.getByRole('button', { name: 'Lower level' })).toBeDisabled();

  await popover.getByRole('button', { name: 'Raise level' }).click();
  await expect(popover.getByTestId('card-level')).toHaveText(/^Level 1 \/ \d+$/);
  await expect(popover).toContainText('x');
  await popover.getByRole('button', { name: 'Lower level' }).click();
  await expect(popover.getByTestId('card-level')).toHaveText(/^Level 0 \/ \d+$/);
  await expect(page).not.toHaveURL(/view=production/);
});

test('a generator bar runs at the cycle time once it is owned and automated', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  const bar = farmers.getByTestId('generator-bar');
  await expect(bar).toHaveCount(0);

  const count = farmers.getByRole('textbox', { name: 'number of Farmers' });
  await count.fill('3');
  await expect(bar).toHaveCount(0);

  await raiseFarmersCard(page);
  await expect(bar).toHaveCount(1);
  const running = await bar.evaluate((node) => getComputedStyle(node).animationName);
  expect(running).toBe('generator-cycle');

  // Numbers stay what was typed: only the bar moves.
  await expect(count).toHaveValue('3');
});

test('tapping an idle generator runs one cycle, and a level change ends it', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  const bar = farmers.getByTestId('generator-bar');
  await expect(bar).toHaveCount(0);

  await farmers.getByRole('button', { name: 'Run Farmers once' }).click();
  await expect(bar).toHaveCount(1);
  expect(await bar.evaluate((node) => getComputedStyle(node).animationIterationCount)).toBe('1');

  await raiseFarmersCard(page);
  await expect(bar).toHaveCount(0);
});

test('an automated generator ignores a tap on its picture', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('textbox', { name: 'number of Farmers' }).fill('2');
  await raiseFarmersCard(page);
  const bar = farmers.getByTestId('generator-bar');
  await expect(bar).toHaveCount(1);
  await farmers.getByRole('button', { name: 'Run Farmers once' }).click();
  await expect(bar).toHaveCount(1);
  expect(await bar.evaluate((node) => getComputedStyle(node).animationIterationCount)).toBe('infinite');
});

test('the info panel lists costs, outputs, generates, modifiers and the automator', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('button', { name: 'Farmers - Tier 1 details' }).click();
  for (const name of ['Costs', 'Outputs', 'Generates', 'Modifiers', 'Automator']) {
    await expect(farmers.getByRole('heading', { name })).toBeVisible();
  }
  await expect(farmers).toContainText('Base per cycle');
  await expect(farmers).toContainText('Average per cycle, with crits');
  await expect(farmers).toContainText('Base per second');
  await expect(farmers).toContainText('Average per second, with crits');
  for (const label of ['Power', 'Discount', 'Speed', 'Crit chance', 'Crit power']) {
    await expect(farmers.getByText(label, { exact: true })).toHaveCount(1);
  }
  await expect(farmers).toContainText('Ringo Ringlet');
  await expect(farmers).toContainText(/Level \d+ \/ \d+/);
  await expect(farmers).not.toContainText('Unlocks at Rank');
  await expect(farmers).not.toContainText('First guaranteed');
});

test('shows the crit note, and the progress-bar note only in the Generators help', async ({ page }) => {
  await openGame(page);
  await expect(page.getByText(/Each generators' visible output is the base value/)).toBeVisible();
  await expect(page.getByRole('img', { name: 'crits' })).toBeVisible();
  await expect(page.getByText(PROGRESS_NOTE)).toHaveCount(0);

  await page.getByRole('button', { name: 'Help: Generators' }).click();
  await expect(page.getByText(PROGRESS_NOTE)).toBeVisible();
  await page.keyboard.press('Escape');
  await raiseFarmersCard(page);
  await expect(page.getByText(PROGRESS_NOTE)).toHaveCount(0);
});

test('shows the researcher description in the automator card', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('button', { name: /Show card$/ }).click();
  await expect(page.getByTestId('card-description')).toContainText(/\dx\/\dx\/\dx\/\.\.\./);
});

test('starts with a Game View header and orders the sections', async ({ page }) => {
  await openGame(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Game View' })).toBeVisible();
  const tops = async (names: string[]) =>
    Promise.all(names.map(async (name) => (await page.getByRole('heading', { name, exact: true }).boundingBox())!.y));
  const [header, missions, resources, boosts, generatorsTop] = (await tops(['Game View', 'Active Missions', 'Resources', 'Boosts', 'Generators'])) as [number, number, number, number, number];
  const stocksTop = (await stocks(page).boundingBox())!.y;
  expect(header).toBeLessThan(missions);
  expect(missions).toBeLessThan(resources);
  expect(resources).toBeLessThan(stocksTop);
  expect(stocksTop).toBeLessThan(boosts);
  expect(boosts).toBeLessThan(generatorsTop);
  for (const name of ['Game View', 'Active Missions', 'Resources', 'Boosts', 'Generators']) {
    await expect(page.getByRole('button', { name: `Help: ${name}` })).toBeVisible();
  }
});

test('shows generator pictures and count boxes at one size on every width', async ({ page }) => {
  await openGame(page);
  const row = generators(page).getByRole('listitem').first();
  const input = (await row.getByRole('textbox').boundingBox())!;
  const picture = (await row.locator('img').first().boundingBox())!;
  expect(input.height).toBeGreaterThanOrEqual(44);
  expect(picture.width).toBeCloseTo(44, 0);
  expect(input.width).toBeCloseTo(112, 0);
});

test('titles each stock, with comrades per second muted at the bottom of the comrade box, and the comrade icon opens Trades', async ({ page }) => {
  await openGame(page);
  // Comrades has a second title for the phone layout; only one of the two is displayed.
  const titles = stocks(page).getByTestId('stock-title').filter({ visible: true });
  await expect(titles).toHaveCount(3);
  await expect(titles.nth(0)).toHaveText('Comrades');
  await expect(titles.nth(1)).toHaveText('Science');
  await expect(titles.nth(2)).toHaveText('Gold');
  expect(await titles.first().evaluate((node) => getComputedStyle(node).textAlign)).toBe('center');
  const footers = stocks(page).getByTestId('stock-footer');
  await expect(footers.first()).toHaveText(/^\S+\/sec$/);
  await expect(footers.first()).toHaveClass(/text-muted/);
  // The three boxes are the same height, with their fields on one line, even when a title wraps.
  const boxes = await stocks(page).locator(':scope > div').evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().height)));
  expect(new Set(boxes).size).toBe(1);
  const fieldTops = await stocks(page).getByRole('textbox').evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().top)));
  expect(new Set(fieldTops).size).toBe(1);
  await expect(stocks(page).getByLabel('Comrades per second')).toHaveCount(0);
  await stocks(page).getByRole('button', { name: 'Open Trades' }).click();
  await expect(page).toHaveURL(/view=production/);
  await expect(page).toHaveURL(/tab=trades/);
});

test('reads scientific notation in comrades and settles it into game format on Tab', async ({ page }) => {
  await openGame(page);
  const comrades = stocks(page).getByRole('textbox').first();
  await comrades.fill('1.6e+18');
  await comrades.press('Tab');
  await expect(comrades).toHaveValue('1.6 BB');
});

test('saves gold across a reload', async ({ page }) => {
  await openGame(page);
  const gold = stocks(page).getByRole('textbox', { name: 'Gold' });
  await gold.fill('1234');
  await page.reload();
  await expect(stocks(page).getByRole('textbox', { name: 'Gold' })).toHaveValue('1,234');
  const saved = await page.evaluate(() => {
    return JSON.parse(localStorage.getItem('adcom-mission-tracker:v2:adcom') ?? '{}').motherland?.form?.Counts?.gold?.gold;
  });
  expect(saved).toBe(1234);
});

test('centres a single mission card', async ({ page }) => {
  await page.goto('?title=ages&mode=evergreen&rank=1');
  const list = page.getByRole('list', { name: 'Current missions' });
  const cards = list.getByRole('listitem');
  await expect(cards.first()).toBeVisible();
  const cardCount = await cards.count();
  const container = (await list.boundingBox())!;
  const first = (await cards.first().boundingBox())!;
  const last = (await cards.last().boundingBox())!;
  // The group of cards sits in the middle whatever its size.
  const left = first.x - container.x;
  const right = container.x + container.width - (last.x + last.width);
  expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  expect(cardCount).toBeGreaterThan(0);
});

test('mission cards have even borders, a text cursor on progress and pointers on buttons', async ({ page }) => {
  await openGame(page);
  const card = page.getByRole('list', { name: 'Current missions' }).getByRole('listitem').first();
  const widths = await card.evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.borderLeftWidth, style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth];
  });
  expect(new Set(widths).size).toBe(1);
  const cursor = (locator: ReturnType<Page['locator']>) => locator.evaluate((node) => getComputedStyle(node).cursor);
  expect(await cursor(card.getByRole('button', { name: /^Edit progress/ }))).toBe('text');
  expect(await cursor(card.getByRole('button', { name: /^Complete mission/ }))).toBe('pointer');
  expect(await cursor(stocks(page).getByRole('textbox').first())).toBe('text');
  expect(await cursor(page.getByRole('button', { name: 'Show Land' }))).toBe('pointer');
});

test('puts the Resources heading outside its container, with always visible inputs', async ({ page }) => {
  await openGame(page);
  const heading = page.getByRole('heading', { name: 'Resources' });
  await expect(heading).toBeVisible();
  await expect(resourcesBox(page).getByRole('heading')).toHaveCount(0);
  const headingBox = (await heading.boundingBox())!;
  const container = (await resourcesBox(page).boundingBox())!;
  expect(headingBox.y + headingBox.height).toBeLessThanOrEqual(container.y);

  await expect(resourcesBox(page).getByRole('button', { name: /^Show / })).toHaveCount(5);
  await expect(resourcesBox(page).getByRole('textbox', { name: /amount$/ })).toBeVisible();
  await expect(generators(page).getByRole('textbox', { name: 'number of Farmers' })).toBeVisible();
});

test('has an Active Missions heading with space above the missions', async ({ page }) => {
  await openGame(page);
  const heading = page.getByRole('heading', { name: 'Active Missions' });
  await expect(heading).toBeVisible();
  const list = (await page.getByRole('list', { name: 'Current missions' }).boundingBox())!;
  const headingBox = (await heading.boundingBox())!;
  expect(headingBox.y + headingBox.height).toBeLessThanOrEqual(list.y);
});

test('keeps the resources in game order, with the amount field beside the active one', async ({ page }) => {
  await openGame(page);
  const list = resourcesBox(page);
  const buttons = list.getByRole('button', { name: /^Show / });
  const order = await buttons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
  expect(order).toHaveLength(5);
  const group = page.getByTestId('active-resource');
  await expect(list.getByRole('textbox')).toHaveCount(1);
  await expect(group.getByRole('textbox', { name: /amount$/ })).toBeVisible();
  // The icon and the resource's name share the highlighted button, then comes the field.
  const button = (await group.getByRole('button').boundingBox())!;
  const name = (await group.getByTestId('active-resource-name').boundingBox())!;
  const input = (await group.getByRole('textbox').boundingBox())!;
  expect(name.x + name.width).toBeLessThanOrEqual(button.x + button.width);
  expect(input.x - (button.x + button.width)).toBeLessThan(8);

  // Picking another resource keeps the order; the field moves to sit after that resource.
  const third = order[2]!;
  await list.getByRole('button', { name: third }).click();
  expect(await buttons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')))).toEqual(order);
  await expect(group.getByRole('button', { name: third })).toHaveCount(1);
  const field = (await group.getByRole('textbox').boundingBox())!;
  const second = (await list.getByRole('button', { name: order[1]! }).boundingBox())!;
  const fourth = (await list.getByRole('button', { name: order[3]! }).boundingBox())!;
  expect(field.x).toBeGreaterThan(second.x + second.width);
  expect(field.x + field.width).toBeLessThan(fourth.x);
});

test('Ages calls its gold Gems, from the game text', async ({ page }) => {
  await page.goto('?title=ages&mode=evergreen');
  const titles = stocks(page).getByTestId('stock-title').filter({ visible: true });
  await expect(titles.nth(2)).toHaveText('Gems');
  await expect(stocks(page).getByRole('textbox', { name: 'Gems' })).toBeVisible();
});

test('stock titles use the mission label style, centred', async ({ page }) => {
  await openGame(page);
  const title = stocks(page).getByTestId('stock-title').filter({ visible: true }).nth(1);
  const label = page.getByRole('list', { name: 'Current missions' }).getByRole('button', { name: /^Complete mission/ }).first().locator('span[aria-hidden]');
  const style = (locator: typeof title) =>
    locator.evaluate((node) => {
      const css = getComputedStyle(node);
      return [css.fontSize, css.fontWeight, css.lineHeight, css.color];
    });
  expect(await style(title)).toEqual(await style(label));
  expect(await title.evaluate((node) => getComputedStyle(node).textAlign)).toBe('center');
});

test('uses the one shared field look in every Game View input', async ({ page }) => {
  await openGame(page);
  await page.getByRole('list', { name: 'Current missions' }).getByRole('button', { name: /^Edit progress/ }).first().click();
  const looks = await page.locator('main input, input').evaluateAll((nodes) =>
    nodes
      .filter((node) => node.getBoundingClientRect().width > 0)
      .map((node) => {
        const style = getComputedStyle(node);
        // Generator counts keep the 44px phone height on every width, so their height is left out.
        return [node.closest('[aria-label=Generators]') ? 'generator' : style.height, style.borderTopWidth, style.backgroundColor, style.fontSize, style.paddingTop, style.borderRadius].join('|');
      })
  );
  expect(looks.length).toBeGreaterThan(5);
  // Stocks and counts only differ in side padding, so the rest must be identical.
  const [generatorLooks, otherLooks] = [looks.filter((look) => look.startsWith('generator')), looks.filter((look) => !look.startsWith('generator'))];
  expect(new Set(otherLooks).size).toBe(1);
  expect(new Set(generatorLooks.map((look) => look.replace('generator|', ''))).size).toBe(1);
  expect(generatorLooks[0]!.replace('generator|', '')).toBe(otherLooks[0]!.split('|').slice(1).join('|'));
});

test('keeps completions, rank and researcher levels from a save made before this work', async ({ page }) => {
  await page.goto('?view=production&mode=evergreen&rank=2');
  await page.getByRole('tab', { name: 'Researchers' }).click();
  await page.getByRole('textbox', { name: /^Level of Ringo Ringlet/ }).fill('2');

  // Rebuild the save under the old unprefixed keys, as the live site wrote them.
  await page.evaluate(() => {
    const prefix = 'adcom-mission-tracker:';
    const form = JSON.stringify(JSON.parse(localStorage.getItem(`${prefix}v2:adcom`) || '{}').motherland.form);
    localStorage.clear();
    localStorage.setItem('CurrentMode', 'main');
    localStorage.setItem('main-CurrentRank', '2');
    localStorage.setItem('main-Completed', 'M0004');
    localStorage.setItem('main-CompletedVisible', 'true');
    localStorage.setItem('main-FormValues', form);
  });

  await page.goto('?view=missions');
  await expect(page.getByRole('button', { name: /^Rank 2, 1 of/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Undo completed mission/ })).toHaveCount(1);

  await page.goto('?view=production');
  await page.getByRole('tab', { name: 'Researchers' }).click();
  await expect(page.getByRole('textbox', { name: /^Level of Ringo Ringlet/ })).toHaveValue('2');
});

test('fits five industries with the selected amount readable at the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('?title=ages&mode=evergreen');
  const amount = page.getByRole('textbox', { name: /amount$/ });
  await expect(amount).toBeVisible();
  expect((await amount.boundingBox())?.width).toBeGreaterThan(40);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  const boxes = await stocks(page).getByRole('textbox').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));
  expect(boxes).toHaveLength(3);
  for (const width of boxes) {
    expect(width).toBeGreaterThan(40);
  }
});

test('never scrolls sideways', async ({ page }) => {
  await openGame(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('generator rows: picture and bar are 44px tall, the second row lines up, and the timer always shows', async ({ page }) => {
  await openGame(page);
  await expect(page.getByRole('heading', { level: 2, name: 'Generators' })).toBeVisible();
  const missionBar = await page.getByRole('list', { name: 'Current missions' }).getByRole('button', { name: /^Edit progress/ }).first().boundingBox();
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  // Row one: picture and bar. Row two: count, name box and card button, one height and lined up.
  const rows = await farmers.evaluate((row) => [...row.children].slice(0, 5).map((cell) => {
    const box = cell.getBoundingClientRect();
    return { top: Math.round(box.top), height: Math.round(box.height), left: Math.round(box.left) };
  }));
  const [picture, bar, count, name, card] = rows as { top: number; height: number; left: number }[];
  // The picture and the count box keep the phone size (44px) on every width.
  expect(picture!.height).toBe(44);
  expect(missionBar!.height).toBeLessThanOrEqual(44);
  expect(bar!.height).toBe(picture!.height);
  expect(new Set([count!.top, name!.top, card!.top]).size).toBe(1);
  expect(new Set([count!.height, name!.height, card!.height]).size).toBe(1);
  expect(count!.left).toBe(picture!.left);
  expect(name!.left).toBe(bar!.left);

  // An idle bar shows its cycle time; a running one keeps a timer on the left too.
  const timer = farmers.getByTestId('generator-timer');
  await expect(timer).not.toBeEmpty();
  await farmers.getByRole('textbox', { name: /^number of/ }).fill('1');
  await raiseFarmersCard(page);
  await expect(farmers.getByTestId('generator-bar')).toBeVisible();
  await expect(timer).not.toBeEmpty();
});

test('the active resource shows its own name beside its icon', async ({ page }) => {
  await openGame(page);
  // The resource's plural name only, not the industry's, inside the highlighted button (owner, 21 November).
  await expect(page.getByTestId('active-resource-name')).toHaveText('Potatoes');
  await expect(resourcesBox(page).getByRole('button', { name: 'Show Potatoes' }).getByTestId('active-resource-name')).toHaveCount(1);
  await resourcesBox(page).getByRole('button', { name: 'Show Land' }).click();
  await expect(page.getByTestId('active-resource-name')).toHaveText('Land');
});

test('the Custom objective link sits inside the centred details container', async ({ page, isMobile }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('button', { name: 'Farmers - Tier 1 details' }).click();
  const panel = farmers.getByTestId('generator-details');
  const link = panel.getByTestId('custom-objective-link');
  await expect(link).toHaveText('Click to set custom objective');
  const box = (await panel.boundingBox())!;
  const at = (await link.boundingBox())!;
  expect(at.x).toBeGreaterThanOrEqual(box.x - 1);
  expect(at.x + at.width).toBeLessThanOrEqual(box.x + box.width + 1);
  // Centred in the same block as the other details.
  expect(Math.abs(at.x - box.x - (box.x + box.width - (at.x + at.width)))).toBeLessThan(4);
  expect(at.height).toBeGreaterThanOrEqual(isMobile ? 44 : 32);
});

test('the info panel is only as wide as its figures, with the quote centred and muted', async ({ page }) => {
  await openGame(page);
  const farmers = generators(page).getByRole('listitem').filter({ hasText: 'Farmers' });
  await farmers.getByRole('button', { name: 'Farmers - Tier 1 details' }).click();
  const panel = farmers.getByTestId('generator-details');
  const row = (await farmers.boundingBox())!;
  const box = (await panel.boundingBox())!;
  expect(box.width).toBeLessThan(row.width);
  // Centred in the row.
  expect(Math.abs(box.x - row.x - (row.x + row.width - (box.x + box.width)))).toBeLessThan(4);
  // No figure wraps onto a second line.
  for (const label of ['Average per second, with crits', 'Base per cycle (2s)']) {
    const height = (await panel.getByText(label, { exact: true }).boundingBox())!.height;
    expect(height, label).toBeLessThan(24);
  }
  const quote = panel.locator('p').first();
  expect(await quote.evaluate((node) => getComputedStyle(node).textAlign)).toBe('center');
  expect(await quote.evaluate((node) => getComputedStyle(node).fontStyle)).toBe('italic');
  const muted = await page.locator('.text-muted').first().evaluate((node) => getComputedStyle(node).color);
  expect(await quote.evaluate((node) => getComputedStyle(node).color)).toBe(muted);
});
