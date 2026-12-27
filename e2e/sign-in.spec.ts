import { expect, test } from '@playwright/test';

import { ADMIN, expectAccessible, signIn, signInAsAdmin } from './support';

test.describe('sign-in', () => {
  test('the public home is accessible', async ({ page }) => {
    // without the booklet's fade-in: half-way through, its text is still too pale
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/home');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page);
  });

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

  test('the password alone does not open the administrator area', async ({ page }) => {
    await signIn(page, ADMIN);
    await expect(page).toHaveURL(/\/second-factor/);

    await page.goto('/user_admin/audit');
    await expect(page).toHaveURL(/\/second-factor\?returnUrl=/);
    // the page is only a courtesy: the backend refuses by itself
    const answer = await page.request.get('/api/v1/audit-events');
    expect(answer.status()).toBe(403);
    await expectAccessible(page);
  });

  test('an administrator signs in and out', async ({ page }) => {
    test.setTimeout(120_000); // it may wait for a code not used yet
    await signInAsAdmin(page);
    await expect(page.getByRole('link', { name: 'Audit log' })).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/(login|home)/);
  });
});
