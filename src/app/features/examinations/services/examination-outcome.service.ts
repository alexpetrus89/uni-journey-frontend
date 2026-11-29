import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ExaminationOutcome } from '../models/examination-outcome.model';

/** Student-facing outcome endpoints (ExaminationOutcomeController). */
@Injectable({ providedIn: 'root' })
export class ExaminationOutcomeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/examination-outcome';

  /** Graded outcomes still waiting for the student's decision. */
  getStudentOutcomes(): Observable<ExaminationOutcome[]> {
    return this.http.get<ExaminationOutcome[]>(this.baseUrl);
  }

  getOutcomeById(id: number): Observable<ExaminationOutcome> {
    return this.http.get<ExaminationOutcome>(`${this.baseUrl}/${id}`);
  }

  /**
   * Closes the outcome without registering it in the booklet: refusing a
   * passing grade, or acknowledging an insufficient/absent result.
   * The backend keeps it in the history (never deleted).
   */
  resolveOutcome(id: number, message?: string): Observable<ExaminationOutcome> {
    return this.http.post<ExaminationOutcome>(`${this.baseUrl}/${id}/resolve`, { message: message ?? null });
  }

  /** @deprecated kept for existing callers: the outcome is resolved, not deleted. */
  deleteOutcome(id: number, message?: string): Observable<ExaminationOutcome> {
    return this.resolveOutcome(id, message);
  }
}
