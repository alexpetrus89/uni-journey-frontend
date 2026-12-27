import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { from, Observable, switchMap } from 'rxjs';

import { API } from '../../core/config/api-endpoints';
import { HANDLES_ERRORS_LOCALLY } from '../../core/interceptors/error-context';
import { createPasskey } from '../../core/session/passkeys';
import { RecoveryCodes, SecondFactorStatus, TotpSetup } from './second-factor.model';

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

  /** Refused while the app is the only factor. */
  removeTotp(): Observable<void> {
    return this.http.delete<void>(`${API.me.secondFactor}/totp`);
  }

  /** The browser creates the key pair, the backend keeps the public half; it also counts as proof. */
  addPasskey(label: string): Observable<RecoveryCodes> {
    const url = `${API.me.secondFactor}/passkeys`;
    return this.http.post<PublicKeyCredentialCreationOptionsJSON>(`${url}/options`, null, { context: local() }).pipe(
      switchMap((options) => from(createPasskey(options))),
      switchMap((credential) => this.http.post<RecoveryCodes>(url, { label, credential }, { context: local() })),
    );
  }

  /** Refused while it is the only factor. */
  removePasskey(id: string): Observable<void> {
    return this.http.delete<void>(`${API.me.secondFactor}/passkeys/${encodeURIComponent(id)}`);
  }

  /** The old codes stop working. */
  replaceRecoveryCodes(): Observable<RecoveryCodes> {
    return this.http.post<RecoveryCodes>(`${API.me.secondFactor}/recovery-codes`, null);
  }
}

const local = () => new HttpContext().set(HANDLES_ERRORS_LOCALLY, true);
