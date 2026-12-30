import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, throwError } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { actionUnavailable, HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, HalResource, linkPath, Rel, Rels } from '../../../core/hal/hal.model';
import { ChooseElectiveRequest, PlanSlot, StudyPlanCourse, StudyPlan, SwapCourseRequest } from '../models/study-plan.model';

@Injectable({ providedIn: 'root' })
export class StudyPlanService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  /** GET /api/v1/study-plan — the authenticated student's plan (HAL). */
  getStudyPlan(): Observable<StudyPlan> {
    return this.http.get<StudyPlan>(API.study_plan.study_plan);
  }

  /**
   * Follows the `replace` link of a plan course, browsing the candidates of `degreeCourse`
   * (the link points to the course's own degree course; only that parameter is changed).
   */
  getCandidates(toReplace: StudyPlanCourse, degreeCourse: string): Observable<StudyPlanCourse[]> {
    return this.coursesOf(toReplace, Rels.REPLACE, degreeCourse);
  }

  /**
   * Follows the `choose` link of an elective slot: the courses that can fill it. For a free choice they
   * are those of `degreeCourse`, the student's own when undefined.
   */
  getElectives(slot: PlanSlot, degreeCourse?: string): Observable<StudyPlanCourse[]> {
    return this.coursesOf(slot, Rels.CHOOSE, degreeCourse);
  }

  /** Follows the `choose` link of a course that can fill the slot. */
  chooseElective(course: StudyPlanCourse): Observable<StudyPlan> {
    const body: ChooseElectiveRequest = { course: course.name, degreeCourse: course.degreeCourse };
    return this.hal.follow<StudyPlan>(course, Rels.CHOOSE, 'PUT', body);
  }

  private coursesOf(resource: HalResource, rel: Rel, degreeCourse?: string): Observable<StudyPlanCourse[]> {
    const path = linkPath(resource, rel);
    if (!path) {
      return throwError(() => actionUnavailable(rel));
    }
    const url = new URL(path, globalThis.location.origin);
    if (degreeCourse) url.searchParams.set('degreeCourse', degreeCourse);
    return this.http
      .get<HalCollection<StudyPlanCourse>>(url.pathname + url.search)
      .pipe(map((c) => [...embedded(c, 'courses')]));
  }

  /** Follows the candidate's `swap` link (present only if it can replace the chosen course). */
  swapCourse(candidate: StudyPlanCourse, request: SwapCourseRequest): Observable<StudyPlan> {
    return this.hal.follow<StudyPlan>(candidate, Rels.SWAP, 'PUT', request);
  }
}
