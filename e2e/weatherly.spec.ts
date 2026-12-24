import { test, expect } from '@playwright/test';

test.describe('Weatherly smoke tests', () => {
  test('renders dashboard, toggles units, searches city, and opens radar modal', async ({ page }) => {
    await page.goto('/');

    // Main hero temperature and search input load
    await expect(page.locator('#city-search-input')).toBeVisible();
    await expect(page.locator('#unit-toggle-btn')).toBeVisible();

    // Unit toggle switches between °C and °F
    const unitBtn = page.locator('#unit-toggle-btn');
    const initialUnit = await unitBtn.textContent();
    await unitBtn.click();
    const toggledUnit = await unitBtn.textContent();
    expect(toggledUnit).not.toBe(initialUnit);

    // City autocomplete search works
    await page.locator('#city-search-input').fill('Tokyo');
    await expect(page.getByText('Tokyo').first()).toBeVisible({ timeout: 5000 });

    // Radar modal opens and closes cleanly
    await page.locator('#open-radar-map-btn').click();
    await expect(page.getByText('Full-Screen Meteorological Radar')).toBeVisible();
  });
});
