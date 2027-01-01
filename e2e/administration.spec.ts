import { BrowserContext, expect, test } from '@playwright/test';

import { ADMIN, expectAccessible, signInAsAdmin } from './support';

test.describe('administration', () => {
  // a code works once: one sign-in for the whole file, its cookies in every test
  let cookies: Awaited<ReturnType<BrowserContext['cookies']>> = [];

  test.beforeAll(async ({ browser }) => {
    test.setTimeout(120_000); // it may wait for a code not used yet
    const context = await browser.newContext();
    await signInAsAdmin(await context.newPage());
    cookies = await context.cookies();
    await context.close();
  });

  test.beforeEach(async ({ context, page }) => {
    await context.addCookies(cookies);
    await page.goto('/user_admin/admin-home');
  });

  test('the audit log shows the sign-in that just happened', async ({ page }) => {
    await page.getByRole('link', { name: 'Audit log' }).click();

    const row = page.getByRole('region', { name: 'Records' }).getByRole('listitem').filter({ hasText: 'Sign in' }).filter({ hasText: ADMIN }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('Succeeded');
    await expectAccessible(page);
  });

  test('the audit log filters by outcome', async ({ page }) => {
    await page.goto('/user_admin/audit');
    await page.getByText('Filters', { exact: true }).click();
    await page.getByLabel('Outcome').selectOption('FAILURE');
    await page.getByRole('button', { name: 'Search' }).click();

    await expect(page.getByText('Active', { exact: true })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Records' }).getByRole('listitem').filter({ hasText: 'Succeeded' })).toHaveCount(0);
  });

  test('an ordinary admin sees only his panels: no administrators, server or Vault', async ({ page }) => {
    const sidebar = page.getByRole('complementary', { name: 'Main navigation' });
    await expect(sidebar.getByRole('link', { name: 'Audit log' })).toBeVisible();
    await expect(sidebar.getByRole('link', { name: 'Administrators' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Server' })).toHaveCount(0);
    await expect(sidebar.getByRole('link', { name: 'Secrets (Vault)' })).toHaveCount(0);

    // typing the address is not enough: the page sends him back to the overview
    await page.goto('/user_admin/server');
    await expect(page).toHaveURL(/\/user_admin\/admin-home/);
  });

  test('locked accounts and monitoring pages open and are accessible', async ({ page }) => {
    await page.getByRole('link', { name: 'Locked accounts', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Locked accounts' })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Monitoring' }).click();
    await expect(page.getByRole('heading', { name: /monitoring/i })).toBeVisible();
  });

  test('an admin adds a prerequisite and takes it away', async ({ page }) => {
    await page.getByRole('link', { name: 'Prerequisites' }).click();
    await page.getByLabel('Degree course').selectOption('INGEGNERIA INFORMATICA E DELL\'AUTOMAZIONE');
    const course = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: /to calcolo numerico/i }) }).first();
    await expectAccessible(page);

    await course.getByRole('button', { name: /^Add a prerequisite to/ }).click();
    const first = page.getByLabel('Exam to pass first');
    await first.selectOption(await first.getByRole('option', { name: /^geometria e algebra/i }).getAttribute('value') ?? '');
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Save' }).click();
    const remove = page.getByRole('button', { name: /^Remove geometria e algebra from the prerequisites of calcolo numerico/i });
    await remove.click();
    await expect(remove).toHaveCount(0);
  });

  test('the overview shows the figures and what to check, the student list opens an account', async ({ page }) => {
    await expect(page.getByRole('region', { name: 'People in the university' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'To check' }).getByText('Locked accounts')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Latest activity' }).getByRole('listitem').filter({ hasText: 'Sign in' }).first()).toBeVisible();
    await expectAccessible(page);

    await page.goto('/user_admin/users/students');
    const student = page.getByRole('listitem').filter({ hasText: '100007' });
    await expectAccessible(page);
    await student.getByRole('link', { name: /^Profiles of / }).click();
    await expect(page).toHaveURL(/\/user_admin\/accounts\//);
  });

  test('an admin starts a password reset and never types a password', async ({ page }) => {
    await page.goto('/user_admin/users/students');
    await page.getByRole('listitem').filter({ hasText: '100007' }).getByRole('link', { name: /^Profiles of / }).click();
    await page.getByRole('button', { name: 'Send a reset link' }).click();

    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('stops working now');
    await expectAccessible(page);
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    // stops here: confirming would void the password of a seeded account
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
  });

  test('my account shows the second factor and replaces the recovery codes', async ({ page }) => {
    await page.getByRole('link', { name: 'My account' }).click();
    const panel = page.getByRole('region', { name: 'Two-step verification' });
    await expect(panel.getByRole('listitem').filter({ hasText: 'Authenticator app' })).toContainText('Connected on');

    await panel.getByRole('button', { name: 'New recovery codes' }).click();
    await page.getByRole('button', { name: 'Create new codes' }).click();
    await expect(panel.getByRole('list').getByRole('listitem')).toHaveCount(10);
    await expectAccessible(page);

    await panel.getByLabel('I have saved the codes').check();
    await panel.getByRole('button', { name: 'Continue' }).click();
    await expect(panel.getByText('Recovery codes left: 10.')).toBeVisible();
  });

  test('leaves a course without professor, then assigns one again', async ({ page }) => {
    await page.getByRole('link', { name: 'Course management' }).click();
    await page.getByLabel('Degree course').selectOption('INGEGNERIA AMBIENTALE');
    await expect(page).toHaveURL(/degree=INGEGNERIA/);
    const course = page.locator('.course').first();
    const professor = course.getByRole('combobox', { name: 'Professor' });

    await course.getByRole('button', { name: /^Change the professor of/ }).click();
    const before = await professor.inputValue();
    expect(before).not.toBe('');
    await expectAccessible(page);
    await course.getByRole('button', { name: 'Remove professor' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Remove professor' }).click();
    await expect(course).toContainText('To assign');

    await page.getByRole('button', { name: 'Without professor' }).click();
    await expect(page.locator('.course')).toHaveCount(1);
    await course.getByRole('button', { name: /^Assign a professor to/ }).click();
    await professor.selectOption(before);
    await course.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Every course has its professor')).toBeVisible();

    // it is on the server, not only on the page
    await page.reload();
    await expect(page.locator('.course').first()).toBeVisible();
    await expect(page.getByText('To assign', { exact: true })).toHaveCount(0);
  });

  test('entrusts the curricula of a degree course to a professor, then takes them back', async ({ page }) => {
    await page.goto('/user_admin/courses?degree=INGEGNERIA%20AMBIENTALE');
    const duties = page.getByRole('region', { name: 'Duties entrusted to professors' }).getByRole('region', { name: 'Curricula' });
    const professor = duties.getByLabel('Entrust it to');
    await professor.selectOption({ index: 1 });
    const holder = duties.getByRole('listitem').filter({ hasText: await professor.inputValue() });
    await duties.getByRole('button', { name: 'Entrust' }).click();
    await expect(holder).toBeVisible();
    await expectAccessible(page);
    await holder.getByRole('button', { name: /^Take back the duty of/ }).click();
    await expect(holder).toHaveCount(0);
  });

  test('changes the profile of the university, and everybody sees it', async ({ page, browser }) => {
    test.setTimeout(60_000);
    await page.getByRole('link', { name: 'University profile' }).click();
    await expect(page.getByRole('heading', { name: 'University profile' })).toBeVisible();
    const phone = page.getByLabel('Phone (optional)');
    const color = page.getByLabel('Colour', { exact: true });
    const before = { phone: await phone.inputValue(), color: await color.inputValue() };
    const text = `Offices closed (${Date.now()})`;

    // the lightest colour that is accepted: everything made from it must still be readable
    await phone.fill('+39 080 123 4567');
    await color.fill('#767676');
    await page.getByRole('button', { name: 'Save the profile' }).click();
    await expect(page.getByText('Profile saved.')).toBeVisible();
    await expect(page.getByRole('contentinfo').getByRole('link', { name: '+39 080 123 4567' })).toBeVisible();

    await page.getByRole('button', { name: 'New notice' }).click();
    await page.getByRole('button', { name: 'Important' }).click();
    await page.getByLabel('Text in Italian').fill('Uffici chiusi');
    await page.getByLabel('Text in English').fill(text);
    await page.getByLabel('Last day (included)').fill('2099-12-31');
    await page.getByRole('button', { name: 'Save the notice' }).click();
    await expect(page.getByRole('region', { name: 'Notices from the university' })).toContainText(text);
    await expectAccessible(page);

    const outside = await browser.newContext({ reducedMotion: 'reduce' }); // the booklet of the home page fades in
    const visitor = await outside.newPage();
    await visitor.goto('/home');
    await expect(visitor.getByRole('region', { name: 'Notices from the university' })).toContainText(text);
    await expect(visitor.getByRole('contentinfo')).toContainText('+39 080 123 4567');
    await expectAccessible(visitor);
    await outside.close();

    // as it was, for the next run
    await phone.fill(before.phone);
    await color.fill(before.color);
    await page.getByRole('button', { name: 'Save the profile' }).click();
    await expect(page.getByRole('contentinfo')).toContainText(before.phone);
    await page.getByRole('button', { name: `Delete the notice: ${text}` }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete the notice' }).click();
    await expect(page.getByText(text)).toHaveCount(0);
  });

  test('writes a regulation for a year to come, and gives it up', async ({ page }) => {
    await page.getByRole('link', { name: 'Regulations' }).click();
    await expect(page.getByRole('region', { name: 'From 2000/2001' })).toContainText('In force');

    await page.getByRole('button', { name: 'New regulation' }).click();
    const year = Number(await page.getByLabel('Valid from the academic year that begins in').inputValue());
    await page.getByLabel("Most exams in a bachelor's degree").fill('21');
    await page.getByRole('button', { name: 'Save the regulation' }).click();
    await expect(page.getByRole('alert')).toContainText('outside their limits');
    await expectAccessible(page);

    await page.getByLabel("Most exams in a bachelor's degree").fill('18');
    await page.getByRole('button', { name: 'Save the regulation' }).click();
    const next = page.getByRole('region', { name: `From ${year}/${year + 1}` });
    await expect(next).toContainText('To come');
    await expectAccessible(page);

    await next.getByRole('button', { name: /^Delete the regulation/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete the regulation' }).click();
    await expect(next).toHaveCount(0);
  });
});
