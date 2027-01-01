import { expect, test } from '@playwright/test';

import { expectAccessible } from './support';

test.describe('registration', () => {
  test('the form asks for no password and always answers "check your e-mail"', async ({ page }) => {
    await page.goto('/registration');
    await expect(page.getByLabel('Password', { exact: true })).toHaveCount(0);

    // a unique address and tax code per run: the answer must be the same anyway
    const run = Date.now().toString().slice(-6);
    const email = `e2e.reg.${run}@example.com`;
    await page.getByLabel('Degree course').selectOption('INGEGNERIA GESTIONALE');
    // the curriculum is asked for because this degree course has some; its study plan is shown before the choice is sent
    await page.getByRole('radio', { name: /^Infrastrutture/ }).check();
    await expect(page.getByRole('region', { name: /^Study plan of Infrastrutture/ })).toContainText('free choice');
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

  test('a master can be asked for with a passport and a bachelor of another country', async ({ page }) => {
    await page.goto('/registration');
    const run = Date.now().toString().slice(-6);
    await page.getByLabel('Degree course').selectOption('INGEGNERIA ELETTRONICA MAGISTRALE');
    await page.getByLabel('Title of the degree').fill('BSc Electrical Engineering');
    await page.getByLabel('University that awarded it').fill('Technische Universiteit Delft');
    await page.getByLabel('Country of that university').selectOption('NL');
    await page.getByLabel('Awarded on').fill('2025-07-10');
    await page.getByLabel(/^E-mail/).fill(`e2e.master.${run}@example.com`);
    await page.getByLabel('First name').fill('Femke');
    await page.getByLabel('Last name').fill('Bakker');
    await page.getByLabel('Date of birth').fill('2002-05-06');
    await page.getByLabel('Identified by').selectOption({ label: 'Passport' });
    await page.getByLabel('Country that issued it').selectOption('NL');
    await page.getByLabel('Passport number').fill(`NX${run}`);
    await page.getByLabel('Phone').fill('+31612345678');
    await page.getByLabel('Street address').fill('Mekelweg 5');
    await page.getByLabel('Country', { exact: true }).selectOption('NL');
    await page.getByLabel('City').fill('Delft');
    await page.getByLabel('Postcode').fill('2628 CD');
    await expectAccessible(page);
    const curricula = page.getByRole('radio');
    if (await curricula.count()) await curricula.first().check();
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.locator('.alert--success')).toContainText('Check your e-mail');
  });

  test('an invitation link opens the professor form and a wrong code is refused at once', async ({ page }) => {
    await page.goto('/registration#invitation=ZZZZ-ZZZZ-ZZZZ');
    await expect(page.getByRole('button', { name: 'Professor' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByLabel('Invitation code')).toHaveValue('ZZZZ-ZZZZ-ZZZZ');

    const run = Date.now().toString().slice(-6);
    await page.getByLabel(/^E-mail/).fill(`e2e.prof.${run}@example.com`);
    await page.getByLabel('First name').fill('Anna');
    await page.getByLabel('Last name').fill('Verdi');
    await page.getByLabel('Date of birth').fill('1980-05-06');
    await page.getByLabel('Tax code').fill(`VRDNNA80E46H${run.slice(0, 3)}X`);
    await page.getByLabel('Phone').fill('+393331234567');
    await page.getByLabel('Street address').fill('Via Roma 1');
    await page.getByLabel('City').fill('Roma');
    await page.getByLabel('Postcode').fill('00100');
    await page.getByLabel('Country').selectOption('IT');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.locator('.field__error')).toContainText('This code is not valid for this e-mail');
    await expect(page.getByLabel('Invitation code')).toBeVisible();
    await expectAccessible(page);
  });

  test('an unknown activation link is refused and the form stays', async ({ page }) => {
    await page.goto('/activate-account#token=not-a-real-token');
    await page.getByLabel('Password', { exact: true }).fill('E2e#Password2026');
    await page.getByLabel('Repeat the password').fill('E2e#Password2026');
    await page.getByRole('button', { name: 'Activate account' }).click();

    await expect(page.getByRole('alert')).toContainText('This activation link is invalid or has expired.');
    await expect(page.getByRole('button', { name: 'Activate account' })).toBeVisible();
  });

  test('the code of an e-mail link travels only in the request that uses it', async ({ page }) => {
    const code = 'one-time-code-under-test';
    const seen: string[] = [];
    page.on('request', async (request) => {
      if (JSON.stringify([request.url(), await request.allHeaders()]).includes(code)) seen.push(`url or header of ${request.url()}`);
      if (request.postData()?.includes(code)) seen.push(`body of ${new URL(request.url()).pathname}`);
    });

    await page.goto(`/reset-password#token=${code}`);
    await page.getByLabel('New password', { exact: true }).fill('E2e#Password2026');
    await page.getByLabel('Repeat the new password').fill('E2e#Password2026');
    await page.locator('form button[type=submit]').click();
    await expect(page.getByRole('alert')).toContainText('Invalid token');
    expect(seen).toEqual(['body of /api/v1/password/reset']);

    // an invitation for an existing account: sign-in first, and its URL does not hold the code either
    seen.length = 0;
    await page.goto(`/account/professor-invitation#invitation=${code}`);
    await expect(page).toHaveURL('/login?returnUrl=%2Faccount%2Fprofessor-invitation');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    expect(seen).toEqual([]);
  });

  test('an activation page without token asks to open the e-mail link again', async ({ page }) => {
    await page.goto('/activate-account');
    await expect(page.getByRole('alert')).toContainText('This link is incomplete.');
  });
});
