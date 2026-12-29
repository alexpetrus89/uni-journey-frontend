import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { ContactDetails, MyAccount } from '../models/account.model';

/** The signed-in account: read everything, change only the contact details. */
@Injectable({ providedIn: 'root' })
export class MyAccountService {
  private readonly http = inject(HttpClient);

  get(): Observable<MyAccount> {
    return this.http.get<MyAccount>(API.me.account);
  }

  /** 400 VALIDATION_FAILED with field errors (street, zipCode, city, country, phone). */
  updateContact(details: ContactDetails): Observable<MyAccount> {
    return this.http.put<MyAccount>(API.me.contact, details);
  }

  /** Ends every session of the account. 403 CURRENT_PASSWORD_INVALID, 409 PASSWORD_REUSED. */
  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.put<void>(API.me.password, { currentPassword, newPassword });
  }

  /** Everything the university holds about this account (GDPR access and portability), as JSON. */
  exportData(): Observable<Blob> {
    return this.http.get(API.me.dataExport, { responseType: 'blob' });
  }
}
