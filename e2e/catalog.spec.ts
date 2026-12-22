import { expect, test } from '@playwright/test';

import { expectAccessible } from './support';

test.describe('catalog', () => {
  test('a visitor finds a degree course and reads its curriculum', async ({ page }) => {
    await page.goto('/catalog');
    await page.getByLabel('Search degree courses').fill('elettronica');
    await expectAccessible(page);
    await page.getByRole('link', { name: /^Ingegneria elettronica 3/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Ingegneria elettronica' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Year 3' })).toBeVisible();
    await expectAccessible(page);
  });
});
