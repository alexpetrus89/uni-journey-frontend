import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection } from '../../../core/hal/hal.model';
import {
  AccountRels,
  AccountView,
  AddStudentProfileRequest,
  addProfileRel,
  LockedAccount,
  ProfileRole,
  removeProfileRel,
} from '../models/account.model';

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

  /** Accounts locked by wrong passwords, most recent first. */
  locked(): Observable<readonly LockedAccount[]> {
    return this.http
      .get<HalCollection<LockedAccount>>(`${API.accounts}/locked`)
      .pipe(map((c) => c._embedded?.['lockedAccounts'] ?? []));
  }

  /** POST unlock: clears the lock and the failed attempts. Works on the account or a locked-list item. */
  unlock(resource: AccountView | LockedAccount): Observable<AccountView> {
    return this.hal.follow<AccountView>(resource, AccountRels.UNLOCK, 'POST');
  }

  /** PUT set-password: policy and history apply; the account is unlocked and the holder notified by e-mail. */
  setPassword(account: AccountView, password: string): Observable<AccountView> {
    return this.hal.follow<AccountView>(account, AccountRels.SET_PASSWORD, 'PUT', { password });
  }
}
