import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, throwError } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, linkPath, Rels } from '../../../core/hal/hal.model';
import { StudyPlanCourse, StudyPlanDto, SwapCourseRequest } from '../models/study-plan.model';

@Injectable({ providedIn: 'root' })
export class StudyPlanService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  /** GET /api/v1/study-plan — the authenticated student's plan (HAL). */
  getStudyPlan(): Observable<StudyPlanDto> {
    return this.http.get<StudyPlanDto>(API.study_plan.study_plan);
  }

  /**
   * Follows the `replace` link of a plan course, browsing the candidates of `degreeCourse`
   * (the link points to the course's own degree course; only that parameter is changed).
   */
  getCandidates(toReplace: StudyPlanCourse, degreeCourse: string): Observable<StudyPlanCourse[]> {
    const path = linkPath(toReplace, Rels.REPLACE);
    if (!path) {
      return throwError(() => new Error(`"${toReplace.name}" cannot be replaced.`));
    }
    const url = new URL(path, globalThis.location.origin);
    url.searchParams.set('degreeCourse', degreeCourse);
    return this.http
      .get<HalCollection<StudyPlanCourse>>(url.pathname + url.search)
      .pipe(map((c) => [...embedded(c, 'courses')]));
  }

  /** Follows the candidate's `swap` link (present only if it can replace the chosen course). */
  swapCourse(candidate: StudyPlanCourse, request: SwapCourseRequest): Observable<StudyPlanDto> {
    return this.hal.follow<StudyPlanDto>(candidate, Rels.SWAP, 'PUT', request);
  }
}
