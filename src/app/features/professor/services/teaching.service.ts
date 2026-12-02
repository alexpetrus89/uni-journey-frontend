import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, HalPage, HalResource, Rels, toPage } from '../../../core/hal/hal.model';
import {
  AppealFilter,
  AppealOutcome,
  CreateAppealRequest,
  ProfessorAppeal,
  RecordOutcomeRequest,
  TeachingCourse,
} from '../models/teaching.model';

@Injectable({ providedIn: 'root' })
export class TeachingService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  getCourses(): Observable<TeachingCourse[]> {
    return this.http
      .get<HalCollection<TeachingCourse>>(API.teaching.courses)
      .pipe(map((c) => [...embedded(c, 'courses')]));
  }

  /** One page of the professor's appeals, filtered by the backend. */
  getAppeals(filter: AppealFilter, page = 0, size = 20): Observable<HalPage<ProfessorAppeal>> {
    const params = new HttpParams().set('filter', filter).set('page', page).set('size', size);
    return this.http
      .get<HalCollection<ProfessorAppeal>>(API.teaching.appeals, { params })
      .pipe(map((c) => toPage(c, 'appeals')));
  }

  /** Follows a paging link (`first`, `prev`, `next`, `last`) of a previously loaded page. */
  getAppealsPage(current: HalPage<ProfessorAppeal>, rel: string): Observable<HalPage<ProfessorAppeal>> {
    const resource: HalResource = { _links: current.links };
    return this.hal.follow<HalCollection<ProfessorAppeal>>(resource, rel).pipe(map((c) => toPage(c, 'appeals')));
  }

  getAppeal(id: number): Observable<ProfessorAppeal> {
    return this.http.get<ProfessorAppeal>(`${API.teaching.appeals}/${id}`);
  }

  /** Follows the course's `create-appeal` link. */
  createAppeal(course: TeachingCourse, request: CreateAppealRequest): Observable<ProfessorAppeal> {
    return this.hal.follow<ProfessorAppeal>(course, Rels.CREATE_APPEAL, 'POST', request);
  }

  /** Follows the appeal's `delete` link (present only when nobody is booked). */
  deleteAppeal(appeal: ProfessorAppeal): Observable<void> {
    return this.hal.follow<void>(appeal, Rels.DELETE, 'DELETE');
  }

  /** Follows the appeal's `outcomes` link (present from the appeal day, when someone is booked). */
  getOutcomes(appeal: ProfessorAppeal): Observable<readonly AppealOutcome[]> {
    return this.hal
      .follow<HalCollection<AppealOutcome>>(appeal, Rels.OUTCOMES)
      .pipe(map((c) => embedded(c, 'outcomes')));
  }

  /** Follows the row's `record` link (absent once the student has closed the outcome). */
  recordOutcome(row: AppealOutcome, request: RecordOutcomeRequest): Observable<AppealOutcome> {
    return this.hal.follow<AppealOutcome>(row, Rels.RECORD, 'PUT', request);
  }
}
