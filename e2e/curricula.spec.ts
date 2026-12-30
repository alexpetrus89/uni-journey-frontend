import { expect, test } from '@playwright/test';

import { CURRICULA_PROFESSOR, expectAccessible, signIn } from './support';

const DEGREE = "INGEGNERIA INFORMATICA E DELL'AUTOMAZIONE";

test.describe.serial('the professor who looks after the curricula', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page, CURRICULA_PROFESSOR);
    await page.getByRole('link', { name: 'Curricula' }).click();
    await page.getByLabel('Degree course').selectOption(DEGREE);
    await expect(page.getByRole('heading', { name: 'Published' })).toBeVisible();
  });

  test('writes a draft until every rule is respected, publishes it and stops offering it', async ({ page }) => {
    test.skip(await page.getByRole('link', { name: 'Continue the draft Reti e sicurezza' }).count() === 0, 'already published in this database');
    await expectAccessible(page);
    await page.getByRole('link', { name: 'Continue the draft Reti e sicurezza' }).click();

    const rules = page.getByRole('complementary', { name: 'Rules' });
    await expect(rules).toContainText('4 rules still to respect');
    await expect(rules.getByRole('button', { name: 'Publish' })).toBeDisabled();
    await expectAccessible(page);

    for (const course of ['tirocinio', 'calcolatori elettronici', 'fondamenti di telecomunicazioni', 'reti di telecomunicazioni',
      'ingegneria del software e fondamenti web', 'controllo digitale'])
      await page.getByRole('checkbox', { name: course }).check();
    await page.getByRole('button', { name: 'Add a choice to year 3' }).click();
    await expectAccessible(page);
    await page.getByRole('dialog').getByRole('button', { name: 'Add the choice' }).click();
    await expect(rules).toContainText('Everything is in order.');

    // what is on screen is what the server has
    await expect(rules).toContainText('Draft saved');
    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'tirocinio' })).toBeChecked();

    await rules.getByRole('button', { name: 'Publish' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Publish' }).click();
    const published = page.getByRole('region', { name: 'Published' }).getByRole('listitem').filter({ hasText: 'Reti e sicurezza' });
    await expect(published).toContainText('180 CFU');

    // the other tests find the curricula of the seed
    await published.getByRole('button', { name: /^Stop offering/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Stop offering' }).click();
    await expect(published).toContainText('Not offered');
  });

  test('starts from a copy, adds a group and deletes the draft', async ({ page }) => {
    const name = `Copia ${Date.now()}`;
    await page.getByLabel('Name', { exact: true }).fill(name);
    await page.getByLabel('Start from').selectOption({ label: 'A copy of Automazione' });
    await page.getByRole('button', { name: 'Start the draft' }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

    await page.getByRole('button', { name: 'Add a choice to year 3' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Semester').selectOption('2');
    await dialog.getByLabel('One course of a group').check();
    await expect(dialog.getByRole('button', { name: 'Add the choice' })).toBeDisabled();
    await dialog.getByRole('checkbox').nth(0).check();
    await dialog.getByRole('checkbox').nth(1).check();
    await dialog.getByRole('button', { name: 'Add the choice' }).click();
    await expect(page.getByRole('complementary', { name: 'Rules' })).toContainText('The groups have enough different courses');

    await page.getByRole('button', { name: 'Delete the draft' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete the draft' }).click();
    await expect(page.getByRole('heading', { name: 'New curriculum' })).toBeVisible();
    await expect(page.getByText(name)).toHaveCount(0);
  });
});
