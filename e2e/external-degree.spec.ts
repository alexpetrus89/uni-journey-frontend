import { expect, test } from '@playwright/test';

import { CONDITIONAL_STUDENT, expectAccessible, signIn, signInAsAdmin } from './support';

/**
 * A degree of another university: the administration rejects it, the student reads why and corrects it, and it waits again. It ends
 * as it began, so that the test can run again on the same database.
 */
test('the administration rejects a degree of another university and the student corrects it', async ({ browser }) => {
  test.setTimeout(150_000); // the administrator's code may have to wait
  const office = await (await browser.newContext()).newPage();
  const student = await (await browser.newContext()).newPage();

  await signIn(student, CONDITIONAL_STUDENT);
  await student.goto('/user_student/examinations/appeals/available');
  await expect(student.getByText('once the administration has verified')).toBeVisible();
  await expect(student.getByRole('button', { name: 'Book', exact: true })).toHaveCount(0);

  await signInAsAdmin(office);
  await office.getByRole('link', { name: 'Degrees of other universities' }).click();
  const degree = office.getByRole('listitem').filter({ hasText: CONDITIONAL_STUDENT });
  await expect(degree).toContainText('To be verified');
  await degree.getByRole('button', { name: 'Reject' }).click();
  await office.getByLabel('Reasons, for the student').fill('The day of the degree is missing in their register.');
  await expectAccessible(office);
  await office.getByRole('button', { name: 'Reject the degree' }).click();
  await expect(degree).toContainText('Not accepted');

  await student.getByRole('link', { name: 'See how it stands' }).click();
  await expect(student.getByText('The day of the degree is missing in their register.')).toBeVisible();
  await student.getByRole('button', { name: 'Correct it' }).click();
  await expectAccessible(student);
  await student.getByRole('button', { name: 'Send it again' }).click();
  await expect(student.getByText('The administration is checking it.')).toBeVisible();

  await office.reload();
  await expect(degree).toContainText('To be verified');
  await student.goto('/account/details');
  await expect(student.getByText('Passport number')).toBeVisible();
});
