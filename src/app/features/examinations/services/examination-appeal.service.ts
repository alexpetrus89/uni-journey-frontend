import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { ExaminationAppeal } from '../models/examination-appeal.model';

/** Student-facing appeal endpoints (ExaminationAppealController). */
@Injectable({ providedIn: 'root' })
export class ExaminationAppealService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/examination-appeal';

  getAvailableAppeals(): Observable<ExaminationAppeal[]> {
    return this.http.get<ExaminationAppeal[]>(`${this.baseUrl}/available`);
  }

  getBookedAppeals(): Observable<ExaminationAppeal[]> {
    return this.http.get<ExaminationAppeal[]>(`${this.baseUrl}/booked`);
  }

  bookAppeal(id: number): Observable<ExaminationAppeal> {
    return this.http.post<ExaminationAppeal>(`${this.baseUrl}/${id}/booking`, {});
  }

  cancelBooking(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}/booking`);
  }
}
