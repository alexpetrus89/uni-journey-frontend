import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../config/api-endpoints';

/** Forgotten-password flow (JSON bodies: the new password never travels in the URL). */
@Injectable({ providedIn: 'root' })
export class PasswordService {
  private readonly http = inject(HttpClient);

  /** POST /password/forgot — sends the reset e-mail, if the account exists. */
  requestReset(email: string): Observable<void> {
    return this.http.post<void>(API.password.forgot, { email });
  }

  /** POST /password/reset — sets the new password with the token from the e-mail. */
  resetPassword(token: string, password: string): Observable<void> {
    return this.http.post<void>(API.password.reset, { token, password });
  }
}
