import { expect, Page, test } from '@playwright/test';

import { ADMIN, expectAccessible, signIn, signInAsAdmin } from './support';

/** A software authenticator that always confirms: Chromium only, like the project's e2e browser. */
async function withAuthenticator(page: Page): Promise<void> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('WebAuthn.enable');
  await devtools.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
      isUserVerified: true, automaticPresenceSimulation: true,
    },
  });
}

test('an administrator adds a passkey, signs in with it and removes it', async ({ page }) => {
  test.setTimeout(120_000); // it may wait for a code not used yet
  const label = `e2e ${Date.now()}`;
  await withAuthenticator(page);
  await signInAsAdmin(page);

  await page.goto('/account/details');
  await page.getByRole('button', { name: 'Add a passkey' }).click();
  await page.getByLabel('Name of the passkey').fill(label);
  await page.getByRole('button', { name: 'Create the passkey' }).click();
  await expect(page.getByText(label)).toBeVisible();
  await expectAccessible(page);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/(login|home)/);
  await signIn(page, ADMIN);
  await expect(page.getByRole('button', { name: 'Use your passkey' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Use your passkey' }).click();
  await expect(page).toHaveURL(/\/user_admin\/admin-home/);

  await page.goto('/account/details');
  await page.getByRole('button', { name: `Remove the passkey ${label}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText(label)).toBeHidden();
});
