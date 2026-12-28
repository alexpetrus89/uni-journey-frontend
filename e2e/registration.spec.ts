import { expect, test } from '@playwright/test';

import { expectAccessible } from './support';

test.describe('registration', () => {
  test('the form asks for no password and always answers "check your e-mail"', async ({ page }) => {
    await page.goto('/registration');
    await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);

    // a unique address and tax code per run: the answer must be the same anyway
    const run = Date.now().toString().slice(-6);
    const email = `e2e.reg.${run}@example.com`;
    await page.getByLabel('Degree course').selectOption({ index: 1 });
    await page.getByLabel(/^E-mail/).fill(email);
    await page.getByLabel('First name').fill('Anna');
    await page.getByLabel('Last name').fill('Verdi');
    await page.getByLabel('Date of birth').fill('2004-05-06');
    await page.getByLabel('Tax code').fill(`VRDNNA04E46H${run.slice(0, 3)}X`);
    await page.getByLabel('Phone').fill('+393331234567');
    await page.getByLabel('Street address').fill('Via Roma 1');
    // the first letters are enough; the postcode and the country follow from the choice
    await page.getByLabel('City').pressSequentially('Altam');
    const suggestion = page.getByRole('listbox', { name: 'Municipalities' }).getByRole('option');
    await expect(suggestion).toContainText('Altamura');
    await expectAccessible(page);
    await suggestion.click();
    await expect(page.getByLabel('City')).toHaveValue('Altamura');
    await expect(page.getByLabel('Postcode')).toHaveValue('70022');
    await expect(page.getByLabel('Country')).toHaveValue('IT');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.locator('.alert--success')).toContainText(`Check your e-mail: we sent the next step to ${email}.`);
    await expectAccessible(page);
  });

  test('an unknown activation link is refused and the form stays', async ({ page }) => {
    await page.goto('/activate-account?token=not-a-real-token');
    await page.getByLabel('Password', { exact: true }).fill('E2e#Password2026');
    await page.getByLabel('Repeat the password').fill('E2e#Password2026');
    await page.getByRole('button', { name: 'Activate account' }).click();

    await expect(page.getByRole('alert')).toContainText('This activation link is invalid or has expired.');
    await expect(page.getByRole('button', { name: 'Activate account' })).toBeVisible();
  });

  test('an activation page without token asks to open the e-mail link again', async ({ page }) => {
    await page.goto('/activate-account');
    await expect(page.getByRole('alert')).toContainText('This link is incomplete.');
  });
});
