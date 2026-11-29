import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { Examination } from '../models/examination.model';

/** Student booklet endpoints (ExaminationController). */
@Injectable({ providedIn: 'root' })
export class ExaminationService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/examination';

  /** Student's booklet — completed examinations. */
  getBooklet(): Observable<Examination[]> {
    return this.http.get<Examination[]>(`${this.baseUrl}/booklet`);
  }

  /** Accepts a passing grade: the backend builds the booklet entry from the outcome. */
  acceptGrade(outcomeId: number): Observable<Examination> {
    return this.http.post<Examination>(`${this.baseUrl}/from-outcome/${outcomeId}`, {});
  }
}
