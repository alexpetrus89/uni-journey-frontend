import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ApiError, ErrorCode, ProblemDetail } from '../models/error/api-error.model';
import { safeReturnUrl } from '../routing/safe-return-url';
import { ClientErrorReporter } from '../services/error/client-error-reporter.service';
import { ErrorService } from '../services/error/error.service';
import { SessionStore } from '../session/session.store';

/** Chiamate che gestiscono da sole il 401: niente redirect al login. */
const SILENT_401_URLS = ['/auth/me', '/auth/login'];

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const errorService = inject(ErrorService);
  const router = inject(Router);
  const reporter = inject(ClientErrorReporter);
  const session = inject(SessionStore);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const apiError = toApiError(err, req);

      // server failures and unreachable server: worth knowing even if the user doesn't tell us
      if (apiError.status === 0 || apiError.status >= 500) {
        reporter.report({
          kind: 'http',
          message: `${req.method} ${req.url.split('?')[0]} -> ${apiError.code}`,
          status: apiError.status,
          traceId: apiError.traceId,
        });
      }

      switch (apiError.code) {
        case 'NETWORK_ERROR':
          errorService.set($localize`Cannot reach the server. Check your connection.`);
          break;

        // Solo la sessione mancante o scaduta porta al login: le credenziali errate
        // restano sulla pagina di login, che mostra il proprio messaggio.
        case 'AUTHENTICATION_REQUIRED':
          if (!SILENT_401_URLS.some(url => req.url.includes(url)) && !router.url.startsWith('/login')) {
            // the session is gone on the backend: forget the cached user too, otherwise the
            // guest guard on /login would send the user straight back to the (stale) home
            session.clear();
            const returnUrl = router.url === '/' ? null : safeReturnUrl(router.url);
            router.navigateByUrl(router.createUrlTree(['/login'], { queryParams: returnUrl ? { returnUrl } : {} }));
          }
          break;

        case 'CSRF_TOKEN_INVALID':
          errorService.set($localize`Your session has expired. Please reload the page and try again.`);
          break;

        case 'ACCESS_DENIED':
          errorService.set($localize`You do not have permission to perform this action.`);
          break;

        case 'TOO_MANY_REQUESTS':
          errorService.set($localize`Too many requests. Please wait and try again.`);
          break;

        default:
          if (apiError.status >= 500) {
            errorService.set(withReference(apiError.message, apiError.traceId));
          }
      }

      // Propaga sempre l'errore al componente per la gestione locale
      return throwError(() => apiError);
    })
  );
};

function toApiError(err: HttpErrorResponse, req: HttpRequest<unknown>): ApiError {
  if (err.status === 0) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      title: $localize`Network error`,
      message: $localize`Cannot reach the server.`,
      path: req.url
    };
  }

  if (isProblemDetail(err.error)) {
    const problem = err.error;
    return {
      status: problem.status,
      code: problem.code ?? codeFromStatus(problem.status),
      title: problem.title ?? err.statusText,
      message: problem.detail ?? problem.title ?? $localize`Unexpected error occurred`,
      path: problem.instance ?? req.url,
      traceId: problem.traceId ?? err.headers.get('X-Request-Id') ?? undefined,
      timestamp: problem.timestamp,
      errors: problem.errors
    };
  }

  // Corpo non RFC 9457 (es. proxy o server non raggiungibile dietro un gateway)
  return {
    status: err.status,
    code: codeFromStatus(err.status),
    title: err.statusText || 'Error',
    message: $localize`Unexpected error occurred`,
    path: req.url,
    traceId: err.headers.get('X-Request-Id') ?? undefined
  };
}

function isProblemDetail(body: unknown): body is ProblemDetail {
  return typeof body === 'object'
    && body !== null
    && typeof (body as ProblemDetail).status === 'number'
    && ('title' in body || 'detail' in body || 'code' in body);
}

function codeFromStatus(status: number): ErrorCode {
  switch (status) {
    case 400: return 'MALFORMED_REQUEST';
    case 401: return 'AUTHENTICATION_REQUIRED';
    case 403: return 'ACCESS_DENIED';
    case 404: return 'RESOURCE_NOT_FOUND';
    case 409: return 'STATE_CONFLICT';
    case 422: return 'BUSINESS_RULE_VIOLATION';
    case 429: return 'TOO_MANY_REQUESTS';
    case 502: return 'UPSTREAM_ERROR';
    case 503: return 'SERVICE_UNAVAILABLE';
    default:  return status >= 500 ? 'INTERNAL_ERROR' : 'UNKNOWN_ERROR';
  }
}

/** Il riferimento permette di ritrovare la richiesta nei log del backend. */
function withReference(message: string, traceId?: string): string {
  return traceId ? $localize`${message} (ref: ${traceId.substring(0, 8)})` : message;
}
