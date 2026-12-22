import { Resource } from '@angular/core';

import { ApiError } from '../core/models/error/api-error.model';

/**
 * The value of a resource, or undefined while there is none (loading, failed).
 *
 * `resource.value()` throws when the resource is in error: read inside a `computed` or an `effect`,
 * it interrupts the change detection and the page stays on its last frame ("Loading…") instead of
 * showing the error. Read the value through this function anywhere the error is not excluded first.
 */
export function valueOf<T>(resource: Resource<T>): T | undefined {
  return resource.hasValue() ? resource.value() : undefined;
}

/**
 * Whether the load failed because the server did not answer or answered 5xx, as opposed to a
 * refusal (404, 403, a missing link) that says something about the requested item.
 */
export function serverFailed(resource: Resource<unknown>): boolean {
  const error = resource.error();
  if (!error) return false;
  // the interceptor rejects with a plain ApiError, which Angular wraps in an Error as its cause
  const status = ((error.cause ?? error) as Partial<ApiError>).status;
  return status !== undefined && (status === 0 || status >= 500);
}
