import { expect, test } from '@playwright/test';

async function signIn(page: import('@playwright/test').Page) {
  await page.goto('admin.html');
  await page.getByRole('link', { name: 'Sign in with Discord' }).click();
  await expect(page.getByRole('heading', { name: 'Update game data' })).toBeVisible();
}
test('admin is a separate entry and only sign-in is visible before authentication', async ({ page }, info) => {
  await page.goto('admin.html');
  await expect(page.getByRole('heading', { name: 'Admin sign-in' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Update game data' })).toHaveCount(0);
  expect((await page.request.get('/api/admin/status')).status()).toBe(401);
  expect((await page.request.post('/api/admin/data-file', { data: {} })).status()).toBe(401);
  await page.screenshot({ path: info.outputPath('admin-signed-out.png'), fullPage: true });
});
test('shows versions, updates data and refreshes status without exposing the password', async ({ page }, info) => {
  await signIn(page);
  await expect(page.getByText('Version 6.59')).toBeVisible();
  await page.getByLabel('Data version').fill('6.60');
  await page.getByLabel('Asset server password').fill('test-only');
  const request = page.waitForRequest((r) => r.url().endsWith('/api/admin/data-file'));
  await page.getByRole('button', { name: 'Update data', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ title: '6bf5', version: '6.60', password: 'test-only', allowDowngrade: false });
  await expect(page.getByRole('status')).toHaveText('Update finished.');
  await expect(page.getByLabel('Asset server password')).toHaveValue('');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: info.outputPath('admin-signed-in.png'), fullPage: true });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Admin sign-in' })).toBeVisible();
});
test('shows running and background timeout states and permits status refresh', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/admin/data-file', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 250));
    await route.fulfill({ status: 504, json: { message: 'Timed out' } });
  });
  await page.getByLabel('Data version').fill('6.60');
  await page.getByLabel('Asset server password').fill('test-only');
  await page.getByRole('button', { name: 'Update data', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Updating…' })).toBeDisabled();
  await expect(page.getByRole('status')).toContainText('still be running in the background');
  await page.getByRole('button', { name: 'Refresh status' }).click();
  await expect(page.getByText('Version 6.59')).toBeVisible();
});
test('shows an update failure inline', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/admin/data-file', (route) => route.fulfill({ status: 502, json: {} }));
  await page.getByLabel('Data version').fill('6.60');
  await page.getByLabel('Asset server password').fill('test-only');
  await page.getByRole('button', { name: 'Update data', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('asset update failed');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
