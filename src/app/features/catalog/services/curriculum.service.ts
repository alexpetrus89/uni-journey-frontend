// features/catalog/services/curriculum.service.ts
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalCollection, toPage } from '../../../core/hal/hal.model';
import { CourseCatalogItem, PageResult } from '../models/course-catalog.model';

@Injectable({ providedIn: 'root' })
export class CurriculumService {
  private readonly http = inject(HttpClient);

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
