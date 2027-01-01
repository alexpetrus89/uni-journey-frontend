import { createHmac } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import AxeBuilder from '@axe-core/playwright';
import { expect, Page } from '@playwright/test';

export const PASSWORD = 'UniJourney2026!';
/**
 * An ordinary administrator (dev seed V1018): every panel but account creation and the server.
 * The super admin (admin@unijourney.test) has a password of his own, kept out of the repositories.
 */
export const ADMIN = 'ops.admin@unijourney.test';
export const STUDENT = 'brant.bjork@unijourney.test';
/** Evaluates the requests to move to the degree course the student may ask for (dev seed V1025). */
export const EVALUATOR = 'chiara.colombo@unijourney.test';
/** Second year of a bachelor, no grade waiting (dev seed V1026). Moves for good: at another run they ask to go back, and somebody else evaluates. */
export const MOVING_STUDENT = 'nadia.greco@unijourney.test';
export const EVALUATOR_OF_THE_OTHER = 'giulia.ferri@unijourney.test';
/** Holds a master and can enroll in another that has one of its exams, evaluated by the professor below (dev seed V1027). */
export const SECOND_MASTER_STUDENT = 'marta.leone@unijourney.test';
export const SECOND_MASTER = 'INGEGNERIA ELETTRONICA MAGISTRALE';
export const SECOND_MASTER_EVALUATOR = 'davide.ricci@unijourney.test';
/** Enrolled in a master with a curriculum: her plan has elective slots (dev seed V1023). */
export const CURRICULUM_STUDENT = 'sofia.marchetti@unijourney.test';
/** Entered a master with a passport and a bachelor of another university, still to verify (dev seed V1029). */
export const CONDITIONAL_STUDENT = 'sanne.devries@unijourney.test';
/** Looks after the curricula of two bachelors, one of them with a draft (dev seed V1024). */
export const CURRICULA_PROFESSOR = 'marco.esposito@unijourney.test';

export async function signIn(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.getByLabel(/e-?mail|username/i).fill(username);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/**
 * The administrator's authenticator app: the TOTP secret and the last 30-second step used, kept in
 * e2e/.auth (git-ignored) because the database remembers the enrollment between runs.
 * If the app was already set up by hand, give its key in E2E_ADMIN_TOTP_SECRET, or let the super
 * admin reset the verification of this account.
 */
interface AdminApp { readonly secret: string; readonly lastStep: number }
const APP_FILE = join(__dirname, '.auth', 'admin-app.json');
const STEP_SECONDS = 30;

function adminApp(): AdminApp {
  if (existsSync(APP_FILE)) return JSON.parse(readFileSync(APP_FILE, 'utf8')) as AdminApp;
  const secret = process.env['E2E_ADMIN_TOTP_SECRET'];
  if (!secret) throw new Error(`${ADMIN} already has an authenticator app: set E2E_ADMIN_TOTP_SECRET or reset its verification.`);
  return { secret, lastStep: 0 };
}

/** RFC 6238 code (SHA-1, 6 digits) of a step. */
export function totp(secret: string, step: number): string {
  const bits = [...secret.replace(/\s/g, '')].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', key).update(counter).digest();
  const offset = mac[mac.length - 1] & 0xf;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/**
 * A code the backend has not seen yet: each step works once, so two sign-ins close together use the
 * current step and the next one (the backend accepts one step of clock drift); a third one waits.
 */
async function nextCode(app: AdminApp): Promise<string> {
  const now = () => Math.floor(Date.now() / 1000 / STEP_SECONDS);
  const step = Math.max(app.lastStep + 1, now());
  while (step > now() + 1) await new Promise((resolve) => setTimeout(resolve, 500));
  mkdirSync(dirname(APP_FILE), { recursive: true });
  writeFileSync(APP_FILE, JSON.stringify({ secret: app.secret, lastStep: step }));
  return totp(app.secret, step);
}

/** Password, then the second step: the first time on a fresh database it connects the app. */
export async function signInAsAdmin(page: Page): Promise<void> {
  await signIn(page, ADMIN);
  await expect(page).toHaveURL(/\/second-factor/);
  const setup = page.getByRole('heading', { name: 'Set up two-step verification' });
  await expect(setup.or(page.getByRole('heading', { name: 'Two-step verification', exact: true }))).toBeVisible();

  if (await setup.isVisible()) {
    await page.getByRole('button', { name: 'Use an authenticator app instead' }).click();
    await page.getByText("I can't scan it").click();
    const secret = (await page.locator('.key').innerText()).replace(/\s/g, '');
    await expectAccessible(page);
    await page.getByLabel('6-digit code').fill(await nextCode({ secret, lastStep: 0 }));
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByRole('list', { name: 'Save your recovery codes' }).getByRole('listitem')).toHaveCount(10);
    await expectAccessible(page);
    await page.getByLabel('I have saved the codes').check();
    await page.getByRole('button', { name: 'Continue' }).click();
  } else {
    await page.getByLabel('Code from the authenticator app').fill(await nextCode(adminApp()));
    await page.getByRole('button', { name: 'Verify' }).click();
  }
  await expect(page).toHaveURL(/\/user_admin\//);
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
