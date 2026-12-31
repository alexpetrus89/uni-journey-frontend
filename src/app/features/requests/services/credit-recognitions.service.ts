import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { CreditRecognition, CreditSheet, CreditsToEvaluate } from '../models/credit-recognition.model';
import { Matches, toRecognitions } from '../models/evaluation.model';

/** The credits already earned in another master: the student reads the files, the professor answers them. */
@Injectable({ providedIn: 'root' })
export class CreditRecognitionsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  mine(): Observable<readonly CreditRecognition[]> {
    return this.http.get<readonly CreditRecognition[]>(API.creditRecognitions);
  }

  list(): Observable<readonly CreditsToEvaluate[]> {
    return this.http.get<HalCollection<CreditsToEvaluate>>(API.teaching.creditRecognitions).pipe(map((collection) => embedded(collection, 'files')));
  }

  sheet(id: string): Observable<CreditSheet> {
    return this.http.get<CreditSheet>(`${API.teaching.creditRecognitions}/${encodeURIComponent(id)}`);
  }

  recognize(sheet: CreditSheet, note: string | null, matches: Matches): Observable<CreditSheet> {
    return this.hal.follow(sheet, Rels.APPROVE, 'POST', { note, recognitions: toRecognitions(matches) });
  }

  reject(sheet: CreditSheet, reasons: string): Observable<CreditSheet> {
    return this.hal.follow(sheet, Rels.REJECT, 'POST', { reasons });
  }
}
