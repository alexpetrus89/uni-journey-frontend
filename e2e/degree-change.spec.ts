import { expect, Page, test } from '@playwright/test';

import { EVALUATOR, EVALUATOR_OF_THE_OTHER, expectAccessible, MOVING_STUDENT, signIn, STUDENT } from './support';

const PDF = { name: 'course programme.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.7\n%%EOF\n') };
const FAKE = { name: 'page.pdf', mimeType: 'application/pdf', buffer: Buffer.from('<html></html>') };

/** One open request for each student: what an interrupted run left behind goes away first. */
async function closeOpenRequest(page: Page): Promise<void> {
  await page.goto('/user_student/requests');
  await expect(page.getByRole('heading', { name: 'My requests' })).toBeVisible();
  const ask = page.getByRole('link', { name: 'Ask to change degree course' });
  const close = page.getByRole('button', { name: /^(Delete the draft|Withdraw the request)$/ });
  await expect(ask.or(close)).toBeVisible();
  if (await close.isVisible()) {
    await close.click();
    await page.getByRole('dialog').getByRole('button', { name: /^(Delete the draft|Withdraw the request)$/ }).click();
  }
  await expect(ask).toBeVisible();
}

test('a student asks to change degree course, with a file, and withdraws the request', async ({ page }) => {
  await signIn(page, STUDENT);
  await closeOpenRequest(page);
  await expectAccessible(page);

  await page.getByRole('link', { name: 'Ask to change degree course' }).click();
  await chooseDestination(page);
  await page.getByRole('radio').first().check();
  await page.getByLabel('Notes (optional)').fill('I would like to keep the exams of the first year.');
  await expectAccessible(page);

  // the content decides, not the name
  await page.getByLabel('Add files').setInputFiles(FAKE);
  await expect(page.getByRole('alert')).toContainText("This file can't be attached");
  await page.getByLabel('Add files').setInputFiles(PDF);
  await expect(page.getByRole('listitem').filter({ hasText: PDF.name })).toBeVisible();

  // the draft is on the server: a reload finds it as it was
  await expect(page).toHaveURL(/degree-change\/[0-9a-f-]{36}$/);
  await page.reload();
  await expect(page.getByLabel('Notes (optional)')).toHaveValue('I would like to keep the exams of the first year.');
  await expect(page.getByRole('radio').first()).toBeChecked();

  await page.getByRole('button', { name: 'Submit the request' }).click();
  await expect(page.getByRole('alert')).toContainText('Write the reasons');
  await page.getByLabel('Reasons').fill('My interests have changed.');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Submit the request' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit the request' }).click();

  const request = page.getByRole('article').first();
  await expect(request.getByText('Submitted', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ask to change degree course' })).toBeHidden();
  await expectAccessible(page);
  const download = page.waitForEvent('download');
  await request.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe(PDF.name);

  await closeOpenRequest(page);
  await expect(page.getByRole('article').first().getByText('Withdrawn', { exact: true })).toBeVisible();
});

/** The degree courses whose requests the two professors of these tests evaluate, and which have curricula: never the student's own. */
async function chooseDestination(page: Page): Promise<string> {
  const destination = page.getByRole('combobox', { name: 'Degree course' });
  const option = destination.locator('option').filter({ hasText: /^\s*Ingegneria (gestionale|informatica)/ }).first();
  const name = ((await option.textContent()) ?? '').trim();
  await destination.selectOption({ label: name });
  return name;
}

/** Submits a request, and returns the name of the degree course it asks for. */
async function submitRequest(page: Page): Promise<string> {
  await page.getByRole('link', { name: 'Ask to change degree course' }).click();
  const name = await chooseDestination(page);
  await page.getByRole('radio').first().check();
  await page.getByLabel('Reasons').fill('My interests have changed.');
  await page.getByRole('button', { name: 'Submit the request' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Submit the request' }).click();
  await expect(page.getByRole('article').first().getByText('Submitted', { exact: true })).toBeVisible();
  return name;
}

test('a professor accepts a request, and the student reads which exams are recognised', async ({ page, browser }) => {
  await signIn(page, STUDENT);
  await closeOpenRequest(page);
  await submitRequest(page);

  const context = await browser.newContext();
  const professor = await context.newPage();
  await signIn(professor, EVALUATOR);
  await professor.getByRole('link', { name: 'Changes of degree course' }).click();
  await expect(professor.getByRole('heading', { name: 'To evaluate' })).toBeVisible();
  await expectAccessible(professor);
  await professor.getByRole('link', { name: /^Evaluate the request of/ }).first().click();
  await expect(professor.getByRole('heading', { name: 'Exams to recognise' })).toBeVisible();
  // every seeded exam is worth at least 6 CFU
  await professor.getByRole('listitem').filter({ hasText: '6 CFU' }).getByRole('combobox').first().selectOption({ index: 1 });
  await expect(professor.getByRole('button', { name: /^Remove / }).first()).toBeVisible();
  await expectAccessible(professor);
  await professor.getByLabel('Message for the student').fill('Welcome among us.');
  await professor.getByRole('button', { name: 'Accept the request' }).click();
  await professor.getByRole('dialog').getByRole('button', { name: 'Accept the request' }).click();
  await expect(professor.getByText('The student starts from year')).toBeVisible();
  await expectAccessible(professor);
  await context.close();

  await page.reload();
  const request = page.getByRole('article').first();
  await expect(request.getByText('Accepted', { exact: true })).toBeVisible();
  await expect(request.getByText('Welcome among us.')).toBeVisible();
  await expect(request.getByText('Recognised exams')).toBeVisible();
  await expectAccessible(page);
  await closeOpenRequest(page);
});

test('a student confirms an accepted request and starts a new career', async ({ page, browser }) => {
  await signIn(page, MOVING_STUDENT);
  await closeOpenRequest(page);
  const destination = await submitRequest(page);

  const context = await browser.newContext();
  const professor = await context.newPage();
  await signIn(professor, /gestionale/i.test(destination) ? EVALUATOR_OF_THE_OTHER : EVALUATOR);
  await professor.goto('/user_professor/degree-changes');
  await professor.getByRole('link', { name: 'Evaluate the request of Nadia Greco' }).click();
  // an integrated exam is there with its modules, both chosen for the course with its name
  await expect(professor.getByRole('button', { name: /^Remove fisica generale \(modulo [AB]\) from fisica generale$/ })).toHaveCount(2);
  await professor.getByRole('button', { name: 'Accept the request' }).click();
  await professor.getByRole('dialog').getByRole('button', { name: 'Accept the request' }).click();
  await expect(professor.getByText('The student starts from year')).toBeVisible();
  await context.close();

  await page.reload();
  const request = page.getByRole('article').first();
  await expect(request.getByText('To be confirmed by')).toBeVisible();
  await request.getByRole('button', { name: 'Confirm the change' }).click();
  await expectAccessible(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Confirm the change' }).click();
  await expect(request.getByText('Confirmed', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ask to change degree course' })).toBeVisible();

  await page.goto('/user_student/careers');
  await expect(page.getByRole('heading', { name: destination })).toBeVisible();
  await expect(page.getByText('by a change of degree course').first()).toBeVisible();
  await page.getByRole('link', { name: 'Booklet', exact: true }).click();
  await expect(page.getByText(/^Recognised from/).first()).toBeVisible();
});
