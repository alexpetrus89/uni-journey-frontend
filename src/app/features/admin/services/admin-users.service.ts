import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import {
  ManagedUser,
  PageResult,
  RegistrationResponse,
  StaffRegistrationRequest,
  UserKind,
} from '../models/admin.model';

@Injectable({ providedIn: 'root' })
export class AdminUsersService {
  private readonly http = inject(HttpClient);

  list(kind: UserKind, page: number, size: number): Observable<PageResult<ManagedUser>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResult<ManagedUser>>(API.admin[kind], { params });
  }

  delete(kind: UserKind, id: string): Observable<void> {
    return this.http.delete<void>(`${API.admin[kind]}/${id}`);
  }

  registerStaff(request: StaffRegistrationRequest): Observable<RegistrationResponse> {
    const url = request.role === 'ADMIN' ? API.admin.admins : API.admin.professors;
    return this.http.post<RegistrationResponse>(url, request);
  }
}
