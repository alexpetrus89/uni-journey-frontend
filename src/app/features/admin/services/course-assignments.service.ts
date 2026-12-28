import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, HalResource, Rels } from '../../../core/hal/hal.model';
import { AssignableProfessor, CourseAssignment } from '../models/course-assignment.model';

/** /api/v1/courses: who teaches what (admin). Every change answers with the updated course. */
@Injectable({ providedIn: 'root' })
export class CourseAssignmentsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  /** The whole curriculum of a degree course, by year and name. */
  list(degreeCourse: string): Observable<readonly CourseAssignment[]> {
    return this.http
      .get<HalCollection<CourseAssignment>>(API.admin.courses, { params: new HttpParams().set('degreeCourse', degreeCourse) })
      .pipe(map((c) => embedded(c, 'courses')));
  }

  professors(): Observable<readonly AssignableProfessor[]> {
    return this.http
      .get<HalCollection<AssignableProfessor>>(`${API.admin.courses}/assignable-professors`)
      .pipe(map((c) => embedded(c, 'professors')));
  }

  /** @param taught a course or one of its modules */
  assign(taught: HalResource, professorCode: string): Observable<CourseAssignment> {
    return this.hal.follow<CourseAssignment>(taught, Rels.ASSIGN_PROFESSOR, 'PUT', { professorCode });
  }

  unassign(taught: HalResource): Observable<CourseAssignment> {
    return this.hal.follow<CourseAssignment>(taught, Rels.UNASSIGN_PROFESSOR, 'DELETE');
  }
}
