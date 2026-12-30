// features/catalog/services/curriculum.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalCollection, toPage } from '../../../core/hal/hal.model';
import { Curriculum } from '../models/curriculum.model';
import { CourseCatalogItem, PageResult } from '../models/course-catalog.model';

@Injectable({ providedIn: 'root' })
export class CurriculumService {
  private readonly http = inject(HttpClient);

  /** The curricula to choose from at the enrollment; none for a degree course that has no curricula. */
  getCurricula(degreeCourse: string): Observable<Curriculum[]> {
    return this.http.get<Curriculum[]>(API.curricula, { params: new HttpParams().set('degreeCourse', degreeCourse) });
  }

  /** Public catalog of a degree course (HAL page, `courses`). */
  getCoursesByDegreeCourse(degreeCourseName: string): Observable<PageResult<CourseCatalogItem>> {
    return this.http
      .get<HalCollection<CourseCatalogItem>>(`${API.course.readPublic}/${encodeURIComponent(degreeCourseName)}`, {
        // a whole curriculum fits in the largest page the backend serves
        params: new HttpParams().set('size', 100),
      })
      .pipe(
        map((c) => toPage(c, 'courses')),
        map((p) => ({ content: [...p.items], totalElements: p.page.totalElements })),
      );
  }
}
