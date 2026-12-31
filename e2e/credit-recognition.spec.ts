import { expect, test } from '@playwright/test';

import { expectAccessible, SECOND_MASTER, SECOND_MASTER_EVALUATOR, SECOND_MASTER_STUDENT, signIn } from './support';

/** She enrolls for good: on a database where it already happened there is nothing left to try. */
test('enrolling in a second master opens the file on the credits already earned, and a professor recognises them', async ({ page, browser }) => {
  await signIn(page, SECOND_MASTER_STUDENT);
  await page.goto('/user_student/careers');
  await expect(page.getByRole('heading', { name: 'Previous careers' })).toBeVisible();
  const enroll = page.getByRole('heading', { name: 'Start another master degree' });
  test.skip(!(await enroll.isVisible()), 'the student is already enrolled');

  await page.getByRole('combobox', { name: 'Master degree course' }).selectOption(SECOND_MASTER);
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Enroll', exact: true }).click();
  await expect(page.getByText('You are enrolled in')).toBeVisible();

  await page.getByRole('link', { name: 'My requests' }).click();
  const file = page.getByRole('article').filter({ hasText: 'Credits already earned' });
  await expect(file.getByText('To evaluate', { exact: true })).toBeVisible();
  await expect(file.getByText('A professor is evaluating which ones count')).toBeVisible();
  await expectAccessible(page);

  const context = await browser.newContext();
  const professor = await context.newPage();
  await signIn(professor, SECOND_MASTER_EVALUATOR);
  await professor.getByRole('link', { name: 'Credits already earned' }).click();
  await expect(professor.getByRole('heading', { name: 'To evaluate' })).toBeVisible();
  await expectAccessible(professor);
  await professor.getByRole('link', { name: 'Evaluate the credits of Marta Leone' }).click();
  // the exam with the same name is already chosen; the free choices of the other master were something else
  await expect(professor.getByRole('button', { name: 'Remove elaborazione avanzata dei segnali from elaborazione avanzata dei segnali' })).toBeVisible();
  await professor.getByRole('button', { name: /^Remove attività a scelta/ }).click();
  await expect(professor.getByText('9 CFU recognised.')).toBeVisible();
  await expectAccessible(professor);
  await professor.getByRole('button', { name: 'Recognise the credits' }).click();
  await professor.getByRole('dialog').getByRole('button', { name: 'Recognise the credits' }).click();
  await expect(professor.getByText('Recognised exams')).toBeVisible();
  await context.close();

  await page.reload();
  await expect(file.getByText('Recognised', { exact: true })).toBeVisible();
  await expect(file.getByText('from elaborazione avanzata dei segnali')).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Booklet' }).click();
  await expect(page.getByText('Recognised from elaborazione avanzata dei segnali')).toBeVisible();
});
