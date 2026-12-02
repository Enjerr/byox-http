import { expect, test } from '@playwright/test';
import { createInspectorApp } from '../../src/ui/server.ts';

test('raw TCP HTTP inspector renders registered routes in browser', async ({ page }) => {
  const app = createInspectorApp();
  const port = await app.server.listen(0, '127.0.0.1');
  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await expect(page.locator('#route-list')).toContainText('/api/routes');
    await expect(page.locator('#metrics-box')).toContainText('Requests:');
  } finally {
    await app.server.close();
  }
});
