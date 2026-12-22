import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { ApiError } from '../models/error/api-error.model';
import { HalResource, linkPath } from './hal.model';

export type HalMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

/**
 * What a page gets when it follows a link the resource does not have: the action was allowed when
 * the button appeared and no longer is, or the button should not have been there.
 */
export function actionUnavailable(rel: string): ApiError {
  return {
    status: 409,
    code: 'STATE_CONFLICT',
    title: `No "${rel}" link`,
    message: $localize`This action is no longer available. Reload the page to see the current state.`,
  };
}

/** Follows HAL links: the URL always comes from the resource, never from string concatenation. */
@Injectable({ providedIn: 'root' })
export class HalClient {
  private readonly http = inject(HttpClient);

  follow<T>(resource: HalResource | null | undefined, rel: string, method: HalMethod = 'GET', body?: unknown): Observable<T> {
    const path = linkPath(resource, rel);
    if (!path) {
      return throwError(() => actionUnavailable(rel));
    }
    switch (method) {
      case 'GET':    return this.http.get<T>(path);
      case 'POST':   return this.http.post<T>(path, body ?? {});
      case 'PUT':    return this.http.put<T>(path, body ?? {});
      case 'DELETE': return this.http.delete<T>(path);
    }
  }
}
