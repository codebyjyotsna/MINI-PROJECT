import { test, expect } from '@playwright/test';

test.describe('Tab Persistence and Rendering', () => {
  test('iterates through all dashboard tabs ensuring no React crashing', async ({ page }) => {
    await page.goto('http://localhost:3000/city/mumbai');
    
    const targetTabs = [
      'Environment', 
      'Mobility', 
      'Infrastructure', 
      'Demographics', 
      'Civic Intelligence', 
      'Governance'
    ];
    
    for (const tabName of targetTabs) {
      // Locate the precise tab trigger button
      const tabTrigger = page.locator(`button:has-text("${tabName}")`).first();
      await tabTrigger.click();
      
      // Give React time to unmount/mount complex Recharts graphs
      await page.waitForTimeout(300);
      
      // Ensure the main app shell remains intact (No White Screen of Death / Error Boundaries triggering)
      const appMain = page.locator('main');
      await expect(appMain).toBeVisible();
      
      // Ensure no strict console errors occur during the transition
      page.on('pageerror', error => {
        expect(error.message).not.toContain('React');
      });
    }
  });
});
