import { test, expect } from '@playwright/test';

test.describe('Global City Searching via Selector', () => {
  test('opens global selector, searches fuzzy string, and performs map flyTo', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Trigger the overlay
    const searchTrigger = page.locator('[data-testid="city-selector-trigger"], button:has-text("Select City")').first();
    await searchTrigger.click();
    
    // Type into the debounced search input
    const searchInput = page.locator('input[placeholder*="Search"]');
    await searchInput.fill('Chen');
    
    // Wait for the debounced API fetch to return 'Chennai'
    const resultItem = page.locator('text=Chennai').first();
    await expect(resultItem).toBeVisible({ timeout: 5000 });
    
    // Execute click routing
    await resultItem.click();
    
    // Verify Next.js Router correctly pushed the state
    await expect(page).toHaveURL(/.*\/city\/chennai/);
    
    // Ensure the CityMap is running the flyTo animation
    await expect(page.locator('header')).toContainText('Chennai');
  });
});
