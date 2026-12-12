import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection, Rels, toPage } from '../../../core/hal/hal.model';
import { AdminPermission } from '../../../core/session/admin-access.model';
import {
  ManagedAdmin,
  ManagedUser,
  PageResult,
  ProfessorInvitation,
  RegistrationResponse,
  StaffRegistrationRequest,
  UserKind,
} from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  list(kind: UserKind, page: number, size: number): Observable<PageResult<ManagedUser>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<HalCollection<ManagedUser>>(API.admin[kind], { params }).pipe(
      map((c) => toPage(c, kind)), // the embedded relation is named like the collection
      map((p) => ({ content: p.items, totalElements: p.page.totalElements })),
    );
  }

  /** Follows the user's `delete` link. */
  delete(user: ManagedUser): Observable<void> {
    return this.hal.follow<void>(user, Rels.DELETE, 'DELETE');
  }

  /**
   * The role picks the endpoint: a professor gets the account data (StaffAccountRequest), an admin
   * the account data and his panels (NewAdminRequest).
   */
  registerStaff(request: StaffRegistrationRequest): Observable<RegistrationResponse> {
    const { role, permissions, ...account } = request;
    return role === 'ADMIN'
      ? this.http.post<RegistrationResponse>(API.admin.admins, { account, permissions: permissions ?? [] })
      : this.http.post<RegistrationResponse>(API.admin.professors, account);
  }

  /** An admin of the list, with his permissions (super admin only). */
  admin(id: string): Observable<ManagedAdmin> {
    return this.http.get<ManagedAdmin>(`${API.admin.admins}/${encodeURIComponent(id)}`);
  }

  /** Follows the admin's `update-permissions` link: the panels he may use from now on. */
  updatePermissions(admin: ManagedAdmin, permissions: readonly AdminPermission[]): Observable<ManagedAdmin> {
    return this.hal.follow<ManagedAdmin>(admin, Rels.UPDATE_PERMISSIONS, 'PUT', { permissions });
  }

  /** Single-use code for a professor's public registration. */
  inviteProfessor(email: string): Observable<ProfessorInvitation> {
    return this.http.post<ProfessorInvitation>(`${API.admin.professors}/invitations`, { email });
  }
}
