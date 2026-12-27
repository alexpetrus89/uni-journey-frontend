import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { API } from '../config/api-endpoints';
import { ApiError } from '../models/error/api-error.model';
import { HANDLES_ERRORS_LOCALLY } from '../interceptors/error-context';
import { signWithPasskey } from './passkeys';
import { SessionChannel } from './session-channel.service';
import { ActiveRoleRequest, AppRole, landingUrl, LoginRequest, needsRoleChoice, SecondFactorRequest, SessionUser } from './session.model';

/**
 * Who is logged in, loaded once from GET /auth/me and shared by guards, shell and pages.
 * An account may hold several roles but acts with one at a time (`activeRole`), chosen after
 * signing in and switchable later. The backend stays the authority: this only avoids showing
 * pages whose calls would fail.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly http = inject(HttpClient);
  private readonly channel = inject(SessionChannel);

  private readonly state = signal<SessionUser | null>(null);
  private readonly failed = signal(false);
  private pending: Promise<SessionUser | null> | null = null;

  readonly user = this.state.asReadonly();
  /**
   * The backend could not say who is signed in (unreachable, 5xx) and no earlier answer is known.
   * Different from a visitor, for whom it answered 401: the guards must not send to the sign-in page.
   */
  readonly unknown = computed(() => this.failed() && this.state() === null);
  readonly isAuthenticated = computed(() => this.state() !== null);
  /** The role the user is acting with; null when not signed in or not chosen yet. */
  readonly activeRole = computed(() => this.state()?.activeRole ?? null);
  /** Every role of the account (ADMIN, PROFESSOR, STUDENT order). */
  readonly roles = computed<readonly AppRole[]>(() => this.state()?.roles ?? []);
  readonly hasSeveralRoles = computed(() => this.roles().length > 1);
  readonly needsRoleChoice = computed(() => needsRoleChoice(this.state()));
  /** Home of the active role, the role choice page, or the public home. */
  readonly home = computed(() => landingUrl(this.state()));

  /**
   * Loads the session once; later calls reuse the answer until {@link refresh} or logout. A failure
   * is not an answer: what was known stays, {@link unknown} tells, and the next call asks again.
   */
  load(): Promise<SessionUser | null> {
    if (this.pending) return this.pending;
    const request: Promise<SessionUser | null> = firstValueFrom(this.http.get<SessionUser>(API.auth.me))
      .catch((err: ApiError) => {
        if (err?.status === 401) return null;
        throw err;
      })
      .then(
        (user) => {
          // a sign-in or sign-out completed meanwhile wins over this older answer
          if (this.pending !== request) return this.state();
          this.failed.set(false);
          this.state.set(user ?? null);
          return user ?? null;
        },
        () => {
          if (this.pending === request) {
            this.pending = null;
            this.failed.set(true);
          }
          return this.state();
        },
      );
    this.pending = request;
    return request;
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
    this.channel.announce();
    return user;
  }

  /**
   * POST /auth/second-factor: the session may then act as ADMIN; an account that is only
   * administrator does so at once. Rejects with the ApiError (SECOND_FACTOR_INVALID, _LOCKED).
   */
  async proveSecondFactor(request: SecondFactorRequest): Promise<SessionUser> {
    const user = await firstValueFrom(this.http.post<SessionUser>(API.auth.secondFactor, request, { context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true) }));
    this.set(user);
    this.channel.announce();
    return user;
  }

  /**
   * The same with a passkey: the browser signs the challenge of the backend. Rejects with a
   * DOMException when the user cancels or the authenticator does not answer.
   */
  async provePasskey(): Promise<SessionUser> {
    const context = new HttpContext().set(HANDLES_ERRORS_LOCALLY, true);
    const url = `${API.auth.secondFactor}/passkey`;
    const options = await firstValueFrom(this.http.post<PublicKeyCredentialRequestOptionsJSON>(`${url}/options`, null, { context }));
    const credential = await signWithPasskey(options);
    const user = await firstValueFrom(this.http.post<SessionUser>(url, { credential }, { context }));
    this.set(user);
    this.channel.announce();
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
    this.channel.announce();
    return user;
  }

  /**
   * Ends the session on the backend; the caller decides where to go next. Rejects with the ApiError
   * and keeps the user when the backend did not confirm: the session may still be open there, and
   * showing a signed-out page would hide it. Repeating the call is safe (it is idempotent).
   */
  async logout(): Promise<void> {
    const context = new HttpContext().set(HANDLES_ERRORS_LOCALLY, true);
    await firstValueFrom(this.http.post<void>(API.auth.logout, null, { context })).catch((err: ApiError) => {
      if (err?.status !== 401) throw err; // 401: the session had already ended
    });
    this.set(null);
    this.channel.announce();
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
    this.failed.set(false);
    this.state.set(user);
    this.pending = Promise.resolve(user);
  }
}
