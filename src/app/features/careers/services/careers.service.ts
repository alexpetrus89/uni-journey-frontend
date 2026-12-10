import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, HalLinks, Rels } from '../../../core/hal/hal.model';
import { Career, EnrollRequest, GraduationRequest } from '../models/career.model';

/** The careers with the links of their collection (`enroll` for the student, `graduate` for the admin). */
export interface Careers {
  readonly items: readonly Career[];
  readonly _links: HalLinks;
}

/** Student careers: /student/careers for the student, /students/{id}/careers for the admin. */
@Injectable({ providedIn: 'root' })
export class CareersService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  /** The logged-in student's careers, newest first. */
  mine(): Observable<Careers> {
    return this.http.get<HalCollection<Career>>(API.careers).pipe(map(toCareers));
  }

  /** Admin: the careers of a student (account id). */
  ofStudent(accountId: string): Observable<Careers> {
    return this.http
      .get<HalCollection<Career>>(`${API.students}/${encodeURIComponent(accountId)}/careers`)
      .pipe(map(toCareers));
  }

  /** Follows `enroll`: a new career with a new register; the previous ones stay. */
  enroll(careers: Careers, request: EnrollRequest): Observable<Career> {
    return this.hal.follow<Career>(careers, Rels.ENROLL, 'POST', request);
  }

  /** Admin, follows `graduate`: awards the degree of the current career, dated today. */
  graduate(careers: Careers, request: GraduationRequest): Observable<unknown> {
    return this.hal.follow<unknown>(careers, Rels.GRADUATE, 'POST', request);
  }
}

function toCareers(collection: HalCollection<Career>): Careers {
  return { items: embedded(collection, 'careers'), _links: collection._links ?? {} };
}
