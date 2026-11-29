import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import {
  AppealOutcome,
  CreateAppealRequest,
  ProfessorAppeal,
  RecordOutcomeRequest,
  TeachingCourse,
} from '../models/teaching.model';

@Injectable({ providedIn: 'root' })
export class TeachingService {
  private readonly http = inject(HttpClient);

  getCourses(): Observable<TeachingCourse[]> {
    return this.http.get<TeachingCourse[]>(API.teaching.courses);
  }

  getAppeals(): Observable<ProfessorAppeal[]> {
    return this.http.get<ProfessorAppeal[]>(API.teaching.appeals);
  }

  createAppeal(request: CreateAppealRequest): Observable<ProfessorAppeal> {
    return this.http.post<ProfessorAppeal>(API.teaching.appeals, request);
  }

  deleteAppeal(id: number): Observable<void> {
    return this.http.delete<void>(`${API.teaching.appeals}/${id}`);
  }

  getOutcomes(appealId: number): Observable<AppealOutcome[]> {
    return this.http.get<AppealOutcome[]>(`${API.teaching.appeals}/${appealId}/outcomes`);
  }

  recordOutcome(appealId: number, register: string, request: RecordOutcomeRequest): Observable<AppealOutcome> {
    return this.http.put<AppealOutcome>(`${API.teaching.appeals}/${appealId}/outcomes/${register}`, request);
  }
}
