import { expect, test } from '@playwright/test';

import { ADMIN, expectAccessible, signIn } from './support';

test.describe('sign-in', () => {
  test('the sign-in page is accessible', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expectAccessible(page);
  });

  test('a wrong password gets the generic message and no hint about the account', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/e-?mail|username/i).fill(ADMIN);
    await page.getByLabel(/password/i).fill('not-the-password-1A!');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByRole('alert')).toContainText('The username or password is not correct.');
    await expect(page).toHaveURL(/\/login/);
  });

  test('an administrator signs in and out', async ({ page }) => {
    await signIn(page, ADMIN);
    await expect(page.getByRole('link', { name: 'Audit log' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/(login|home)/);
  });
});
