import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { ProfessorProfileRequest, ProfileCreated, StudentProfileRequest } from '../models/account.model';

/** Self-service profiles of the signed-in account (any active role, or none). */
@Injectable({ providedIn: 'root' })
export class MyProfilesService {
  private readonly http = inject(HttpClient);

  /** 409 PROFILE_EXISTS or CONFLICT_OF_INTEREST (detail names the courses). */
  becomeStudent(request: StudentProfileRequest): Observable<ProfileCreated> {
    return this.http.post<ProfileCreated>(API.me.studentProfile, request);
  }

  /** 400 INVALID_INVITATION, 409 PROFILE_EXISTS. */
  becomeProfessor(request: ProfessorProfileRequest): Observable<ProfileCreated> {
    return this.http.post<ProfileCreated>(API.me.professorProfile, request);
  }
}
