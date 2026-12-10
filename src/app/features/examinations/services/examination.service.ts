import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { Examination } from '../models/examination.model';
import { ExaminationOutcome } from '../models/examination-outcome.model';

/** Student booklet endpoints (ExaminationController, HAL). */
@Injectable({ providedIn: 'root' })
export class ExaminationService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);
  private readonly baseUrl = '/api/v1/examination';

  /**
   * Student's booklet — completed examinations. Without `register`, the current career's; with
   * it, the booklet of another of the student's careers (e.g. the bachelor during the master).
   */
  getBooklet(register?: string | null): Observable<readonly Examination[]> {
    return this.http
      .get<HalCollection<Examination>>(`${this.baseUrl}/booklet`, register ? { params: { register } } : {})
      .pipe(map((c) => embedded(c, 'examinations')));
  }

  /** Follows the outcome's `accept` link: the backend builds the booklet entry from it. */
  acceptGrade(outcome: ExaminationOutcome): Observable<Examination> {
    return this.hal.follow<Examination>(outcome, Rels.ACCEPT, 'POST');
  }
}
