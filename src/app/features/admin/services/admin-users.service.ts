import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection, Rels, toPage } from '../../../core/hal/hal.model';
import {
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

  /** The role picks the endpoint; the body is the account data only (the backend StaffAccountRequest). */
  registerStaff(request: StaffRegistrationRequest): Observable<RegistrationResponse> {
    const { role, ...account } = request;
    const url = role === 'ADMIN' ? API.admin.admins : API.admin.professors;
    return this.http.post<RegistrationResponse>(url, account);
  }

  /** Single-use code for a professor's public registration. */
  inviteProfessor(email: string): Observable<ProfessorInvitation> {
    return this.http.post<ProfessorInvitation>(`${API.admin.professors}/invitations`, { email });
  }
}
