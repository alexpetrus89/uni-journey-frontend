import { HttpClient } from '@angular/common/http';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { API } from '../config/api-endpoints';
import { AdminAccess, AdminRequirement, allows, NO_ADMIN_ACCESS } from './admin-access.model';
import { SessionStore } from './session.store';

/**
 * What the signed-in admin may open (GET /api/v1/me/admin-access), for the menu, the home and the
 * route guards. Only a hint for the UI: the backend checks every request on its own. Loaded when
 * the session acts as admin, cleared otherwise.
 */
@Injectable({ providedIn: 'root' })
export class AdminAccessStore {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);

  private readonly state = signal<AdminAccess | null>(null);
  private loadedFor: string | null = null;
  private pending: Promise<AdminAccess> | null = null;

  readonly access = this.state.asReadonly();
  readonly isSuperAdmin = computed(() => this.state()?.superAdmin ?? false);

  constructor() {
    effect(() => {
      const key = this.keyOf();
      if (key === null) {
        this.reset();
      } else if (key !== this.loadedFor) {
        void this.load();
      }
    });
  }

  can(requirement: AdminRequirement): boolean {
    return allows(this.state(), requirement);
  }

  /** The access of the current admin session, fetched once per account; none outside the admin role. */
  load(): Promise<AdminAccess> {
    const key = this.keyOf();
    if (key === null) return Promise.resolve(NO_ADMIN_ACCESS);
    if (key === this.loadedFor && this.state()) return Promise.resolve(this.state()!);
    if (this.pending && key === this.loadedFor) return this.pending;
    this.loadedFor = key;
    const request = firstValueFrom(this.http.get<AdminAccess>(API.me.adminAccess))
      .catch(() => NO_ADMIN_ACCESS)
      .then((access) => {
        if (this.loadedFor === key) this.state.set(access);
        return access;
      })
      .finally(() => {
        if (this.pending === request) this.pending = null;
      });
    this.pending = request;
    return request;
  }

  /** After the super admin changes something that affects his own view (none today) or on demand. */
  refresh(): Promise<AdminAccess> {
    this.reset();
    return this.load();
  }

  private reset(): void {
    this.loadedFor = null;
    this.pending = null;
    this.state.set(null);
  }

  private keyOf(): string | null {
    const user = this.session.user();
    return user && user.activeRole === 'ROLE_ADMIN' ? user.username : null;
  }
}
