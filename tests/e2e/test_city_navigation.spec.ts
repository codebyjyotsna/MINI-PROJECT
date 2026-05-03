import { test, expect } from '@playwright/test';

test.describe('City Navigation & Core Component Rendering', () => {
  test('navigates to Mumbai and validates Map & Widgets load cleanly', async ({ page }) => {
    // 1. Initial Page Load
    await page.goto('http://localhost:3000/city/mumbai');
    
    // 2. Validate Header & Shell configuration
    await expect(page.locator('header')).toBeVisible();
    await expect(page.locator('header')).toContainText(/Mumbai/i, { timeout: 10000 });
    
    // 3. Verify MapLibre GL Canvas loads without WebGL crashing
    const mapCanvas = page.locator('.maplibregl-canvas');
    await expect(mapCanvas).toBeVisible();
    
    // 4. Default Tab checks (Environment)
    // The AQI visual component must be rendered to pass
    const aqiComponent = page.locator('text=Air Quality Index').first();
    await expect(aqiComponent).toBeVisible();
  });
});
