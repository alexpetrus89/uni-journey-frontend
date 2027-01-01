import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection, HalPage, HalResource, Rels, toPage } from '../../../core/hal/hal.model';
import { DeclaredDegree } from '../../../shared/external-degree/external-degree.model';

/** A degree declared by a student. Links: `approve` and `reject` (POST) while it waits for an answer. */
export interface StudentDegree extends HalResource, DeclaredDegree {
  readonly studentId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
}

/** The degrees of other universities the students declared, those to check first (admin). */
@Injectable({ providedIn: 'root' })
export class ExternalDegreesService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  list(size: number): Observable<HalPage<StudentDegree>> {
    return this.http.get<HalCollection<StudentDegree>>(API.admin.externalDegrees, { params: new HttpParams().set('page', 0).set('size', size) })
      .pipe(map(degrees));
  }

  /** Follows a paging link (`self`, `prev`, `next`) of a page already loaded. */
  page(current: HalPage<StudentDegree>, rel: string): Observable<HalPage<StudentDegree>> {
    return this.hal.follow<HalCollection<StudentDegree>>({ _links: current.links }, rel).pipe(map(degrees));
  }

  /** The version read goes with the answer: 409 if the student has changed the degree meanwhile. */
  verify(degree: StudentDegree): Observable<StudentDegree> {
    return this.hal.follow<StudentDegree>(degree, Rels.APPROVE, 'POST', { version: degree.version });
  }

  reject(degree: StudentDegree, reasons: string): Observable<StudentDegree> {
    return this.hal.follow<StudentDegree>(degree, Rels.REJECT, 'POST', { version: degree.version, reasons });
  }
}

function degrees(collection: HalCollection<StudentDegree>): HalPage<StudentDegree> {
  return toPage(collection, 'externalDegrees');
}
