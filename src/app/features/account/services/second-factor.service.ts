import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HANDLES_ERRORS_LOCALLY } from '../../../core/interceptors/error-context';
import { RecoveryCodes, SecondFactorStatus, TotpSetup } from '../models/second-factor.model';

/** The signed-in administrator's second factor. The proof at sign-in is SessionStore's. */
@Injectable({ providedIn: 'root' })
export class SecondFactorService {
  private readonly http = inject(HttpClient);

  status(): Observable<SecondFactorStatus> {
    return this.http.get<SecondFactorStatus>(API.me.secondFactor);
  }

  /** A new secret for the authenticator app; the one in use works until the new one is confirmed. */
  startTotp(): Observable<TotpSetup> {
    return this.http.post<TotpSetup>(`${API.me.secondFactor}/totp`, null, { context: local() });
  }

  /** The first code of the app; it also counts as proof for this session. */
  confirmTotp(code: string): Observable<RecoveryCodes> {
    return this.http.post<RecoveryCodes>(`${API.me.secondFactor}/totp/confirmation`, { code }, { context: local() });
  }

  /** The old codes stop working. */
  replaceRecoveryCodes(): Observable<RecoveryCodes> {
    return this.http.post<RecoveryCodes>(`${API.me.secondFactor}/recovery-codes`, null);
  }
}

const local = () => new HttpContext().set(HANDLES_ERRORS_LOCALLY, true);
