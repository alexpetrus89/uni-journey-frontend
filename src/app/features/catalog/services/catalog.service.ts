import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { DegreeCourse } from '../../degree_course/models/degree-course.model';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  /** The degree course catalog changes rarely: fetched once per visit and shared. */
  private readonly catalog$ = this.http.get<DegreeCourse[]>(API.degreeCourse.catalog).pipe(shareReplay({ bufferSize: 1, refCount: false }));

  getCatalog(): Observable<DegreeCourse[]> {
    return this.catalog$;
  }
}
