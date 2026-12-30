import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, Rels } from '../../../core/hal/hal.model';
import { CoursePrerequisites, PrerequisiteItem } from '../models/prerequisite.model';

/** /api/v1/prerequisites (admin). Every change answers with the whole degree course: it moves the candidates of others too. */
@Injectable({ providedIn: 'root' })
export class PrerequisitesService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  list(degreeCourse: string): Observable<readonly CoursePrerequisites[]> {
    return this.http
      .get<HalCollection<CoursePrerequisites>>(API.admin.prerequisites, { params: new HttpParams().set('degreeCourse', degreeCourse) })
      .pipe(map((c) => embedded(c, 'courses')));
  }

  add(candidate: PrerequisiteItem): Observable<readonly CoursePrerequisites[]> {
    return this.hal.follow<HalCollection<CoursePrerequisites>>(candidate, Rels.ADD_PREREQUISITE, 'PUT').pipe(map((c) => embedded(c, 'courses')));
  }

  remove(prerequisite: PrerequisiteItem): Observable<readonly CoursePrerequisites[]> {
    return this.hal.follow<HalCollection<CoursePrerequisites>>(prerequisite, Rels.REMOVE_PREREQUISITE, 'DELETE').pipe(map((c) => embedded(c, 'courses')));
  }
}
