import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import {
  ActivationRequest,
  RegistrationRequest,
  RegistrationRequested,
} from '../../../core/models/registration/registration-request.model';
import { RegistrationResponse } from '../../../core/models/registration/registration-response.model';

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);

  /**
   * POST /registration: public self-registration of students and invited professors.
   * Always 202: the outcome arrives by e-mail (activation link, or a notice to an existing account).
   */
  register(request: RegistrationRequest): Observable<RegistrationRequested> {
    return this.http.post<RegistrationRequested>(API.registration.register, request);
  }

  /** POST /registration/activation: creates the account from the e-mail link with the chosen password. */
  activate(request: ActivationRequest): Observable<RegistrationResponse> {
    return this.http.post<RegistrationResponse>(API.registration.activation, request);
  }
}
