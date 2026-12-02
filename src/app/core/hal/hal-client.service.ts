import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { HalResource, linkPath } from './hal.model';

export type HalMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/** Follows HAL links: the URL always comes from the resource, never from string concatenation. */
@Injectable({ providedIn: 'root' })
export class HalClient {
  private readonly http = inject(HttpClient);

  follow<T>(resource: HalResource | null | undefined, rel: string, method: HalMethod = 'GET', body?: unknown): Observable<T> {
    const path = linkPath(resource, rel);
    if (!path) {
      return throwError(() => new Error(`Action "${rel}" is not available for this resource.`));
    }
    switch (method) {
      case 'GET':    return this.http.get<T>(path);
      case 'POST':   return this.http.post<T>(path, body ?? {});
      case 'PUT':    return this.http.put<T>(path, body ?? {});
      case 'DELETE': return this.http.delete<T>(path);
    }
  }
}
