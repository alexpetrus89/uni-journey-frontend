import { expect, Locator, Page, test } from '@playwright/test';

import { expectAccessible, signIn } from './support';

/**
 * The life of an exam, one step per test. The steps cannot follow one another on a single exam
 * session: bookings close the day before the exam and grading opens on the exam day. Each test
 * starts from a session of its own that the dev seed (backend, V1013) dates relative to the day
 * the database is created, all of the same student and professor.
 *
 * Accepting a grade is final: run them on a fresh database, as CI does.
 */
const STUDENT = 'alessio.deluca@unijourney.test';
const REGISTER = '100007';
const PROFESSOR = 'davide.ricci@unijourney.test';

function item(page: Page, text: RegExp): Locator {
  return page.getByRole('listitem').filter({ hasText: text });
}

test.describe('exams', () => {
  test('a student books an exam and cancels the booking', async ({ page }) => {
    const course = /circuiti elettronici 2/i;
    await signIn(page, STUDENT);

    await page.goto('/user_student/examinations/appeals/available');
    await expect(item(page, course)).toBeVisible();
    await expectAccessible(page);
    await item(page, course).getByRole('button', { name: 'Book', exact: true }).click();
    await expect(page.getByText(/^Booked: circuiti elettronici 2/i)).toBeVisible();
    await expect(item(page, course)).toHaveCount(0);

    await page.goto('/user_student/examinations/appeals/booked');
    await item(page, course).getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel booking' }).click();
    await expect(item(page, course)).toHaveCount(0);

    // the place is free again
    await page.goto('/user_student/examinations/appeals/available');
    await expect(item(page, course).getByRole('button', { name: 'Book', exact: true })).toBeVisible();
  });

  test('the scheduling form is closed until the professor asks for it', async ({ page }) => {
    await signIn(page, PROFESSOR);

    await page.goto('/user_professor/appeals');
    const submit = page.getByRole('button', { name: 'Schedule exam' });
    await expect(page.getByRole('heading', { name: 'Schedule an exam' })).toBeVisible();
    await expect(submit).toBeHidden();

    await page.goto('/user_professor');
    await page.getByRole('link', { name: 'Schedule an exam' }).first().click();
    await expect(submit).toBeVisible();
    await expectAccessible(page);
  });

  test('a professor records a grade and the student receives it', async ({ page, browser }) => {
    const course = /elettronica digitale/i;
    await signIn(page, PROFESSOR);

    await page.goto('/user_professor/appeals');
    await page.getByRole('button', { name: 'To grade' }).click();
    await item(page, course).getByRole('link', { name: 'Record results' }).click();

    const student = item(page, new RegExp(REGISTER));
    await expect(student.getByText('To grade')).toBeVisible();
    await expectAccessible(page);
    await student.getByRole('spinbutton', { name: `Grade for ${REGISTER}` }).fill('27');
    await student.getByRole('spinbutton', { name: `Grade for ${REGISTER}` }).blur();
    await student.getByRole('button', { name: 'Save' }).click();
    await expect(student.getByText('27 / 30')).toBeVisible();

    const studentContext = await browser.newContext();
    try {
      const studentPage = await studentContext.newPage();
      await signIn(studentPage, STUDENT);
      await studentPage.goto('/user_student/examinations/outcomes');
      await expect(item(studentPage, course).getByText('27', { exact: true })).toBeVisible();
    } finally {
      await studentContext.close();
    }
  });

  test('a student accepts a grade into the booklet', async ({ page }) => {
    const course = /dispositivi elettronici/i;
    await signIn(page, STUDENT);

    await page.goto('/user_student/examinations/booklet');
    const record = page.getByRole('region', { name: 'Recorded exams' }).getByRole('listitem');
    await expect(record.first()).toBeVisible();
    await expect(record.filter({ hasText: course })).toHaveCount(0);

    await page.goto('/user_student/examinations/outcomes');
    await item(page, course).getByRole('link', { name: 'Decide' }).click();
    await expect(page.getByRole('button', { name: 'Accept and record' })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Accept and record' }).click();

    await expect(page).toHaveURL(/\/examinations\/booklet$/);
    await expect(record.filter({ hasText: course })).toContainText('30');

    // the decision is taken: the result no longer waits for one
    await page.goto('/user_student/examinations/outcomes');
    await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
    await expect(item(page, course)).toHaveCount(0);
  });
});
