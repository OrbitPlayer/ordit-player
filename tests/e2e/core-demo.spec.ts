import { test, expect } from '@playwright/test';

test('core demo loads and exposes player', async ({ page }) => {
  await page.goto('http://127.0.0.1:5173');
  // Ensure stage exists
  await expect(page.locator('#stage')).toBeVisible();
  // The demo exposes player on window
  const hasPlayer = await page.evaluate(() => typeof (window as any).player !== 'undefined');
  expect(hasPlayer).toBe(true);
  // Snapshot fields exist
  const state = await page.evaluate(() => (window as any).player.getState());
  expect(state).toHaveProperty('muted');
  expect(state).toHaveProperty('playing');
});
