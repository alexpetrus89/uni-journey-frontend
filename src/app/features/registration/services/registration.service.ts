import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { RegistrationRequest } from '../../../core/models/registration/registration-request.model';
import { RegistrationResponse } from '../../../core/models/registration/registration-response.model';

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);

  /** POST /registration — public self-registration of students and invited professors. */
  register(request: RegistrationRequest): Observable<RegistrationResponse> {
    return this.http.post<RegistrationResponse>(API.registration.register, request);
  }
}
