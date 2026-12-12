import AxeBuilder from '@axe-core/playwright';
import { expect, Page } from '@playwright/test';

export const PASSWORD = 'UniJourney2026!';
/**
 * An ordinary administrator (dev seed V1018): every panel but account creation and the server.
 * The super admin (admin@unijourney.test) has a password of his own, kept out of the repositories.
 */
export const ADMIN = 'ops.admin@unijourney.test';
export const STUDENT = 'brant.bjork@unijourney.test';

export async function signIn(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(/e-?mail|username/i).fill(username);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/**
 * WCAG 2.1 A and AA rules checked by axe on the page as it is now. Fails with the list of
 * violations (rule, impact, element) so the report says what to fix.
 */
export async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const violations = results.violations.map((v) => `${v.impact ?? 'n/a'} ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`);
  expect(violations, violations.join('\n')).toEqual([]);
}
