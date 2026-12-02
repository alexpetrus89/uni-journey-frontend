import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { ExaminationAppeal } from '../models/examination-appeal.model';

/** Student-facing appeal endpoints (ExaminationAppealController, HAL). */
@Injectable({ providedIn: 'root' })
export class ExaminationAppealService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);
  private readonly baseUrl = '/api/v1/examination-appeal';

  getAvailableAppeals(): Observable<readonly ExaminationAppeal[]> {
    return this.http
      .get<HalCollection<ExaminationAppeal>>(`${this.baseUrl}/available`)
      .pipe(map((c) => embedded(c, 'appeals')));
  }

  getBookedAppeals(): Observable<readonly ExaminationAppeal[]> {
    return this.http
      .get<HalCollection<ExaminationAppeal>>(`${this.baseUrl}/booked`)
      .pipe(map((c) => embedded(c, 'appeals')));
  }

  /** Follows the appeal's `book` link (present only while booking is allowed). */
  bookAppeal(appeal: ExaminationAppeal): Observable<ExaminationAppeal> {
    return this.hal.follow<ExaminationAppeal>(appeal, Rels.BOOK, 'POST');
  }

  /** Follows the appeal's `cancel-booking` link (present only up to the appeal day). */
  cancelBooking(appeal: ExaminationAppeal): Observable<void> {
    return this.hal.follow<void>(appeal, Rels.CANCEL_BOOKING, 'DELETE');
  }
}
