import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { ExaminationOutcome } from '../models/examination-outcome.model';

/** Student-facing outcome endpoints (ExaminationOutcomeController, HAL). */
@Injectable({ providedIn: 'root' })
export class ExaminationOutcomeService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);
  private readonly baseUrl = '/api/v1/examination-outcome';

  /** Graded outcomes still waiting for the student's decision. */
  getStudentOutcomes(): Observable<readonly ExaminationOutcome[]> {
    return this.http
      .get<HalCollection<ExaminationOutcome>>(this.baseUrl)
      .pipe(map((c) => embedded(c, 'outcomes')));
  }

  getOutcomeById(id: number): Observable<ExaminationOutcome> {
    return this.http.get<ExaminationOutcome>(`${this.baseUrl}/${id}`);
  }

  /**
   * Follows the `resolve` link: closes the outcome without registering it in the booklet
   * (refusing a passing grade, or acknowledging an insufficient/absent result). It stays in history.
   */
  resolveOutcome(outcome: ExaminationOutcome, message?: string): Observable<ExaminationOutcome> {
    return this.hal.follow<ExaminationOutcome>(outcome, Rels.RESOLVE, 'POST', { message: message ?? null });
  }
}
