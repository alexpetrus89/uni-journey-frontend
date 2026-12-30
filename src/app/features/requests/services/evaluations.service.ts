import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { EvaluationSheet, Matches, RequestToEvaluate } from '../models/evaluation.model';

/** The requests to change degree course, for the professor who evaluates those of the destination. */
@Injectable({ providedIn: 'root' })
export class EvaluationsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  list(): Observable<readonly RequestToEvaluate[]> {
    return this.http.get<HalCollection<RequestToEvaluate>>(API.teaching.degreeChanges).pipe(map((collection) => embedded(collection, 'requests')));
  }

  sheet(id: string): Observable<EvaluationSheet> {
    return this.http.get<EvaluationSheet>(`${API.teaching.degreeChanges}/${encodeURIComponent(id)}`);
  }

  accept(sheet: EvaluationSheet, entryYear: number, note: string | null, matches: Matches): Observable<EvaluationSheet> {
    const recognitions = Object.entries(matches).filter(([, exams]) => exams.length).map(([courseId, examIds]) => ({ courseId, examIds }));
    return this.hal.follow(sheet, Rels.APPROVE, 'POST', { entryYear, note, recognitions });
  }

  reject(sheet: EvaluationSheet, reasons: string): Observable<EvaluationSheet> {
    return this.hal.follow(sheet, Rels.REJECT, 'POST', { reasons });
  }
}
