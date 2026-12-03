import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { AccountView, AddStudentProfileRequest, addProfileRel, ProfileRole, removeProfileRel } from '../models/account.model';

/** /api/v1/accounts: an account with all its profiles (admin). Writes follow the HAL links of the account. */
@Injectable({ providedIn: 'root' })
export class AccountsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  get(userId: string): Observable<AccountView> {
    return this.http.get<AccountView>(`${API.accounts}/${encodeURIComponent(userId)}`);
  }

  /** POST add-profile-<role>: STUDENT needs degree course + ordering, the others no body. */
  addProfile(account: AccountView, role: ProfileRole, body?: AddStudentProfileRequest): Observable<AccountView> {
    return this.hal.follow<AccountView>(account, addProfileRel(role), 'POST', body);
  }

  /** DELETE remove-profile-<role>. 409 LAST_PROFILE when it is the only one. */
  removeProfile(account: AccountView, role: ProfileRole): Observable<AccountView> {
    return this.hal.follow<AccountView>(account, removeProfileRel(role), 'DELETE');
  }
}
