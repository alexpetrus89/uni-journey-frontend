import { expect, test } from '@playwright/test';

import { expectAccessible, signIn, STUDENT } from './support';

test.describe('student', () => {
  test.beforeEach(async ({ page }) => signIn(page, STUDENT));

  test('the home page is accessible', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    await expectAccessible(page);
  });

  test('my account shows the identity read-only and downloads the personal data', async ({ page }) => {
    await page.goto('/account/details');
    await expect(page.getByRole('heading', { name: 'My account' })).toBeVisible();
    await expectAccessible(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download my data' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^unijourney-my-data-.*\.json$/);
  });

  test('the study plan shows the passed courses and opens the replacement of an elective', async ({ page }) => {
    await page.goto('/study_plan/read');
    await expect(page.getByRole('region', { name: 'Your progress' })).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'passed on' }).first()).toBeAttached();
    await expectAccessible(page);

    await page.getByRole('button', { name: /^Replace / }).first().click();
    await expect(page.getByRole('dialog', { name: /^Replace / })).toBeVisible();
    await expectAccessible(page);
  });

  test('the careers page opens with the current career and downloads its documents', async ({ page }) => {
    await page.goto('/user_student/careers');
    await expect(page.getByText('CFU earned')).toBeVisible();
    await expectAccessible(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Enrollment certificate' }).click();
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  });
});
