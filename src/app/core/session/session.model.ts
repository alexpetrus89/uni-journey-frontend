export type AppRole = 'ROLE_ADMIN' | 'ROLE_PROFESSOR' | 'ROLE_STUDENT';

/** GET /api/v1/auth/me (backend LoginResponse). */
export interface SessionUser {
  readonly username: string;
  readonly role: AppRole;
  readonly message?: string;
}

/** Landing page of each role (the backend uses the same paths in RedirectLoginServiceImpl for OAuth logins). */
export const HOME_BY_ROLE: Readonly<Record<AppRole, string>> = {
  ROLE_STUDENT: '/user_student/student-home',
  ROLE_PROFESSOR: '/user_professor/professor-home',
  ROLE_ADMIN: '/user_admin/admin-home',
};

/** POST /api/v1/auth/login */
export interface LoginRequest {
  readonly username: string;
  readonly password: string;
}
