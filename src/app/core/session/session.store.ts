import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, firstValueFrom, map, of } from 'rxjs';

import { API } from '../config/api-endpoints';
import { AppRole, HOME_BY_ROLE, LoginRequest, SessionUser } from './session.model';

/**
 * Who is logged in, loaded once from GET /auth/me and shared by guards, shell and pages.
 * The backend stays the authority: this only avoids showing pages whose calls would fail.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly http = inject(HttpClient);

  private readonly state = signal<SessionUser | null>(null);
  private pending: Promise<SessionUser | null> | null = null;

  readonly user = this.state.asReadonly();
  readonly isAuthenticated = computed(() => this.state() !== null);
  readonly role = computed(() => this.state()?.role ?? null);
  readonly home = computed(() => {
    const role = this.role();
    return role ? HOME_BY_ROLE[role] : '/home';
  });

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

  hasRole(...roles: AppRole[]): boolean {
    const role = this.role();
    return role !== null && roles.includes(role);
  }

  /**
   * Form login. The caller then navigates inside the app: going through the backend redirect
   * (GET /auth/profile) would leave for app.frontend.base-url, which may be another origin
   * (e.g. http://localhost behind nginx while the dev server runs on :4200).
   */
  async login(request: LoginRequest): Promise<SessionUser> {
    const user = await firstValueFrom(this.http.post<SessionUser>(API.auth.login, request));
    this.state.set(user);
    this.pending = Promise.resolve(user);
    return user;
  }

  /** Ends the session on the backend; the caller decides where to go next. */
  async logout(): Promise<void> {
    await firstValueFrom(this.http.post<void>(API.auth.logout, null)).catch(() => undefined);
    this.state.set(null);
    this.pending = Promise.resolve(null);
  }
}
