import { HalResource, linkPath } from '../../../core/hal/hal.model';

/** Profile kinds as written in /accounts/{id}/profiles/{ROLE}. */
export type ProfileRole = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export const PROFILE_ROLES: readonly { role: ProfileRole; label: string; icon: string }[] = [
  { role: 'ADMIN', label: $localize`Administrator`, icon: 'fa-user-shield' },
  { role: 'PROFESSOR', label: $localize`Professor`, icon: 'fa-chalkboard-user' },
  { role: 'STUDENT', label: $localize`Student`, icon: 'fa-user-graduate' },
];

/**
 * GET /api/v1/accounts/{userId} (admin). HAL links: `self`, and `add-profile-<role>` /
 * `remove-profile-<role>` only when the action is allowed.
 */
export interface AccountView extends HalResource {
  readonly id: string;
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly taxCode: string;
  /** e.g. ["ROLE_PROFESSOR", "ROLE_STUDENT"]; read through {@link profileRoles}. */
  readonly roles: readonly string[];
  readonly student?: { readonly register: string; readonly degreeCourse: string | { readonly name?: string } | null } | null;
  readonly professor?: { readonly professorCode: string } | null;
  /** Sign-in state. Links `unlock` (POST) and `set-password` (PUT) appear only when allowed. */
  readonly security?: AccountSecurity | null;
}

export interface AccountSecurity {
  /** Locked after too many consecutive wrong passwords; only an unlock or a new password lifts it. */
  readonly locked: boolean;
  readonly failedLoginAttempts: number;
  readonly lastFailedLogin: string | null;
  readonly passwordExpiresOn: string | null;
  /** An expired password blocks the sign-in until it is changed. */
  readonly passwordExpired: boolean;
}

/** GET /api/v1/accounts/locked: `_embedded.lockedAccounts`, each with `account` and `unlock` links. */
export interface LockedAccount extends HalResource {
  readonly id: string;
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly roles: readonly string[];
  readonly failedLoginAttempts: number;
  readonly lastFailedLogin: string | null;
}

export const AccountRels = {
  UNLOCK: 'unlock',             // POST
  SET_PASSWORD: 'set-password', // PUT { password }
} as const;

/** POST /accounts/{id}/profiles/STUDENT */
export interface AddStudentProfileRequest {
  readonly degreeCourseName: string;
  readonly ordering: string;
}

/** Roles of an account without the ROLE_ prefix (accepts both spellings). */
export function profileRoles(account: Pick<AccountView, 'roles'>): ProfileRole[] {
  return account.roles.map((r) => r.replace(/^ROLE_/, '') as ProfileRole);
}

export function addProfileRel(role: ProfileRole): string {
  return `add-profile-${role.toLowerCase()}`;
}

export function removeProfileRel(role: ProfileRole): string {
  return `remove-profile-${role.toLowerCase()}`;
}

export function degreeCourseName(account: AccountView): string | null {
  const course = account.student?.degreeCourse;
  return typeof course === 'string' ? course : (course?.name ?? null);
}

/** Account id of a profile listed by /students, /professors, /admins: from its `account` link, else its own id. */
export function accountIdOf(item: HalResource & { readonly id: string }): string {
  const path = linkPath(item, 'account');
  const last = path?.split('?')[0].split('/').filter(Boolean).pop();
  return last ? decodeURIComponent(last) : item.id;
}
