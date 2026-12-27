export type AppRole = 'ROLE_ADMIN' | 'ROLE_PROFESSOR' | 'ROLE_STUDENT';

/** Display order of the roles (same as the backend: ADMIN, PROFESSOR, STUDENT). */
export const APP_ROLES: readonly AppRole[] = ['ROLE_ADMIN', 'ROLE_PROFESSOR', 'ROLE_STUDENT'];

/**
 * GET /api/v1/auth/me, POST /auth/login and PUT /auth/active-role (backend LoginResponse).
 * One account can hold several roles; it acts with one of them at a time (`activeRole`).
 * `activeRole` is null right after signing in with several roles, until the user picks one, and
 * never ROLE_ADMIN before the second factor is proved.
 */
/**
 * The second factor the ADMIN role needs in this session: to set up (never done, or reset), to
 * prove (at every sign-in, and again after 12 hours), or proved. Other accounts need none.
 */
export type SecondFactorState = 'NOT_NEEDED' | 'SETUP_REQUIRED' | 'REQUIRED' | 'PROVED';

export interface SessionUser {
  readonly username: string;
  readonly roles: readonly AppRole[];
  readonly activeRole: AppRole | null;
  readonly secondFactor?: SecondFactorState;
  readonly message?: string;
}

/** Landing page of each role (the backend uses the same paths in RedirectLoginServiceImpl for OAuth logins). */
export const HOME_BY_ROLE: Readonly<Record<AppRole, string>> = {
  ROLE_STUDENT: '/user_student/student-home',
  ROLE_PROFESSOR: '/user_professor/professor-home',
  ROLE_ADMIN: '/user_admin/admin-home',
};

/** Where signed-in users without an active role choose one. */
export const CHOOSE_ROLE_URL = '/choose-role';

/** Where administrators set up or prove their second factor. */
export const SECOND_FACTOR_URL = '/second-factor';

/** True when the second factor comes before acting with `role`: only ADMIN needs one. */
export function secondFactorFirst(user: SessionUser | null, role: AppRole): boolean {
  return role === 'ROLE_ADMIN' && (user?.secondFactor === 'REQUIRED' || user?.secondFactor === 'SETUP_REQUIRED');
}

/** An account that is only administrator: nothing to do before the second factor. */
export function needsSecondFactor(user: SessionUser | null): boolean {
  return user !== null && user.activeRole === null && user.roles.length === 1 && secondFactorFirst(user, user.roles[0]);
}

/** True when the user is signed in but must pick the role to act with before using role pages. */
export function needsRoleChoice(user: SessionUser | null): boolean {
  return user !== null && user.activeRole === null && user.roles.length > 0 && !needsSecondFactor(user);
}

/** First page after signing in: the active role's home, the second factor, the role choice, or the public home. */
export function landingUrl(user: SessionUser | null): string {
  if (user?.activeRole) return HOME_BY_ROLE[user.activeRole];
  if (needsSecondFactor(user)) return SECOND_FACTOR_URL;
  return needsRoleChoice(user) ? CHOOSE_ROLE_URL : '/home';
}

/** POST /api/v1/auth/login */
export interface LoginRequest {
  readonly username: string;
  readonly password: string;
}

/** POST /api/v1/auth/second-factor */
export interface SecondFactorRequest {
  readonly method: 'TOTP' | 'RECOVERY_CODE';
  readonly code: string;
}

/** PUT /api/v1/auth/active-role */
export interface ActiveRoleRequest {
  readonly role: AppRole;
}
