import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { DegreeDuty, DutyHolder } from '../models/professor-duty.model';

/** /api/v1/professor-duties (admin). Every change answers with all the duties of the degree course. */
@Injectable({ providedIn: 'root' })
export class ProfessorDutiesService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  list(degreeCourse: string): Observable<readonly DegreeDuty[]> {
    return this.http
      .get<HalCollection<DegreeDuty>>(API.admin.professorDuties, { params: new HttpParams().set('degreeCourse', degreeCourse) })
      .pipe(map(duties));
  }

  entrust(duty: DegreeDuty, professorCode: string): Observable<readonly DegreeDuty[]> {
    return this.hal.follow<HalCollection<DegreeDuty>>(duty, Rels.ENTRUST, 'POST', { professorCode }).pipe(map(duties));
  }

  withdraw(holder: DutyHolder): Observable<readonly DegreeDuty[]> {
    return this.hal.follow<HalCollection<DegreeDuty>>(holder, Rels.WITHDRAW, 'DELETE').pipe(map(duties));
  }
}

function duties(collection: HalCollection<DegreeDuty>): readonly DegreeDuty[] {
  return embedded(collection, 'duties');
}
