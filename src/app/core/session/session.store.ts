import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, firstValueFrom, map, of } from 'rxjs';

import { API } from '../config/api-endpoints';
import { HANDLES_ERRORS_LOCALLY } from '../interceptors/error-context';
import { ActiveRoleRequest, AppRole, landingUrl, LoginRequest, needsRoleChoice, SessionUser } from './session.model';

/**
 * Who is logged in, loaded once from GET /auth/me and shared by guards, shell and pages.
 * An account may hold several roles but acts with one at a time (`activeRole`), chosen after
 * signing in and switchable later. The backend stays the authority: this only avoids showing
 * pages whose calls would fail.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly http = inject(HttpClient);

  private readonly state = signal<SessionUser | null>(null);
  private pending: Promise<SessionUser | null> | null = null;

  readonly user = this.state.asReadonly();
  readonly isAuthenticated = computed(() => this.state() !== null);
  /** The role the user is acting with; null when not signed in or not chosen yet. */
  readonly activeRole = computed(() => this.state()?.activeRole ?? null);
  /** Every role of the account (ADMIN, PROFESSOR, STUDENT order). */
  readonly roles = computed<readonly AppRole[]>(() => this.state()?.roles ?? []);
  readonly hasSeveralRoles = computed(() => this.roles().length > 1);
  readonly needsRoleChoice = computed(() => needsRoleChoice(this.state()));
  /** Home of the active role, the role choice page, or the public home. */
  readonly home = computed(() => landingUrl(this.state()));

  /** Loads the session once; later calls reuse the result until {@link refresh} or logout. */
  load(): Promise<SessionUser | null> {
    this.pending ??= firstValueFrom(
      this.http.get<SessionUser>(API.auth.me).pipe(
        map((user) => user ?? null),
        catchError(() => of(null)),
      ),
    ).then((user) => {
      this.state.set(user);
      return user;
    });
    return this.pending;
  }

  refresh(): Promise<SessionUser | null> {
    this.pending = null;
    return this.load();
  }

  /** Whether the ACTIVE role is one of these (what the backend authorizes right now). */
  hasRole(...roles: AppRole[]): boolean {
    const role = this.activeRole();
    return role !== null && roles.includes(role);
  }

  /** Whether the account holds the role, active or not. */
  holdsRole(role: AppRole): boolean {
    return this.roles().includes(role);
  }

  /**
   * Form login. The caller then navigates inside the app: going through the backend redirect
   * (GET /auth/profile) would leave for app.frontend.base-url, which may be another origin
   * (e.g. http://localhost behind nginx while the dev server runs on :4200).
   */
  async login(request: LoginRequest): Promise<SessionUser> {
    const user = await firstValueFrom(this.http.post<SessionUser>(API.auth.login, request, { context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true) }));
    this.set(user);
    return user;
  }

  /**
   * PUT /auth/active-role: the backend replaces the authorities of the session. Rejects with the
   * ApiError (e.g. ROLE_NOT_GRANTED) and keeps the current state on failure.
   */
  async setActiveRole(role: AppRole): Promise<SessionUser> {
    const body: ActiveRoleRequest = { role };
    const user = await firstValueFrom(this.http.put<SessionUser>(API.auth.activeRole, body));
    this.set(user);
    return user;
  }

  /** Ends the session on the backend; the caller decides where to go next. */
  async logout(): Promise<void> {
    await firstValueFrom(this.http.post<void>(API.auth.logout, null)).catch(() => undefined);
    this.set(null);
    // the logout deletes the XSRF-TOKEN cookie: get a new one now, so the next sign-in (or
    // password reset request) is accepted at the first attempt
    await firstValueFrom(this.http.get(API.csrf.csrf)).catch(() => undefined);
  }

  /**
   * Forgets the signed-in user without calling the backend: the session is already gone there
   * (expired, revoked by an admin, ended by a password reset).
   */
  clear(): void {
    this.set(null);
  }

  private set(user: SessionUser | null): void {
    this.state.set(user);
    this.pending = Promise.resolve(user);
  }
}
