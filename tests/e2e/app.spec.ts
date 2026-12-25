import { expect, test } from '@playwright/test';

test.describe('TechPulse AI UI', () => {
  test('renders header, category navigation, and persists theme toggle', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('TechPulse AI').first()).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Primary categories' })).toBeVisible();

    const themeBtn = page.getByRole('button', { name: /Switch appearance/i });
    await themeBtn.click();
    const storedAfterClick = await page.evaluate(() => localStorage.getItem('techpulse_theme'));
    expect(storedAfterClick).toBeTruthy();

    await page.reload();
    const storedAfterReload = await page.evaluate(() => localStorage.getItem('techpulse_theme'));
    expect(storedAfterReload).toBe(storedAfterClick);
  });

  test('has no horizontal overflow on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflows).toBe(false);
  });

  test('navigates to bookmarks, settings, status, and admin login', async ({ page }) => {
    await page.goto('/bookmarks');
    await expect(page.getByRole('heading', { name: /Saved Articles/i })).toBeVisible();

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /Preferences/i })).toBeVisible();

    await page.goto('/status');
    await expect(page.getByRole('heading', { name: /System & Ingestion Status/i })).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /Admin Sign In/i })).toBeVisible();
  });
});
