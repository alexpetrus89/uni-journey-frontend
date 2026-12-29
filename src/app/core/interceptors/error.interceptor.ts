import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpXsrfTokenExtractor } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, Observable, of, retry, switchMap, throwError, timer } from 'rxjs';
import { API } from '../config/api-endpoints';
import { ApiError, ErrorCode, ProblemDetail } from '../models/error/api-error.model';
import { messageForCode } from '../models/error/error-messages';
import { HANDLES_ERRORS_LOCALLY } from './error-context';
import { OneTimeLink } from '../routing/one-time-link';
import { safeReturnUrl } from '../routing/safe-return-url';
import { ClientErrorReporter } from '../services/error/client-error-reporter.service';
import { ErrorService } from '../services/error/error.service';
import { SECOND_FACTOR_URL } from '../session/session.model';
import { SessionStore } from '../session/session.store';

/** Chiamate che gestiscono da sole il 401: niente redirect al login. */
const SILENT_401_URLS = ['/auth/me', '/auth/login'];

/** Metodi che si possono ripetere senza effetti doppi: solo questi vengono ritentati su un 503. */
const IDEMPOTENT_METHODS = ['GET', 'HEAD', 'OPTIONS'];
/** Tetto all'attesa chiesta dal server con Retry-After: oltre, meglio mostrare l'errore. */
export const MAX_RETRY_AFTER_MS = 10_000;

/** Header that carries the CSRF token (same as withXsrfConfiguration in app.config.ts). */
const XSRF_HEADER = 'X-XSRF-TOKEN';

/** Segna la richiesta gia' ripetuta dopo il rinnovo del token CSRF, per non andare in loop. */
const CSRF_RETRIED = new HttpContextToken<boolean>(() => false);

/** Segna la richiesta gia' ripetuta dopo la nuova conferma del secondo fattore. */
const STEPPED_UP = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const context: Deps = {
    errorService: inject(ErrorService),
    router: inject(Router),
    link: inject(OneTimeLink),
    reporter: inject(ClientErrorReporter),
    session: inject(SessionStore),
    http: inject(HttpClient),
    xsrf: inject(HttpXsrfTokenExtractor),
    injector: inject(Injector),
  };
  return send(req, next, context);
};

interface Deps {
  readonly errorService: ErrorService;
  readonly router: Router;
  readonly link: OneTimeLink;
  readonly reporter: ClientErrorReporter;
  readonly session: SessionStore;
  readonly http: HttpClient;
  readonly xsrf: HttpXsrfTokenExtractor;
  readonly injector: Injector;
}

function send(req: HttpRequest<unknown>, next: HttpHandlerFn, deps: Deps): Observable<HttpEvent<unknown>> {
  return next(req).pipe(
    // 503 with Retry-After on a GET: the backend asked us to come back shortly, so do it once
    retry({ count: 1, delay: (err: unknown) => retryAfter(req, err) }),
    catchError((err: HttpErrorResponse) => {
      const apiError = toApiError(err, req);

      // token CSRF mancante o scaduto (cookie cancellato dal logout, sessione nuova): se ne chiede
      // uno nuovo e si ripete la richiesta una volta sola. The header goes on here: Angular's XSRF
      // interceptor runs before this one, so the repeated request (sent through next) skips it.
      if (apiError.code === 'CSRF_TOKEN_INVALID' && !req.context.get(CSRF_RETRIED)) {
        return deps.http.get<{ token?: string }>(API.csrf.csrf).pipe(
          catchError(() => of(null)),
          switchMap((fresh) => {
            const token = deps.xsrf.getToken() ?? fresh?.token;
            const retried = req.clone({
              context: copyContext(req.context).set(CSRF_RETRIED, true),
              ...(token ? { setHeaders: { [XSRF_HEADER]: token } } : {}),
            });
            return send(retried, next, deps);
          }),
        );
      }

      // a critical action wants a recent second factor: ask for it, then repeat the request once.
      // Cancelled: the page gets the error, whose text says that nothing was done.
      if (apiError.code === 'SECOND_FACTOR_STEP_UP' && !req.context.get(STEPPED_UP)) {
        return from(askSecondFactor(deps.injector)).pipe(
          switchMap((proved) => proved
            ? send(req.clone({ context: copyContext(req.context).set(STEPPED_UP, true) }), next, deps)
            : throwError(() => apiError)),
        );
      }

      apiError.shownGlobally = handleGlobally(apiError, req, deps);

      // Propaga sempre l'errore al componente per la gestione locale
      return throwError(() => apiError);
    })
  );
}

/** The dialog is loaded only when needed: few users ever see it. */
async function askSecondFactor(injector: Injector): Promise<boolean> {
  const { StepUpService } = await import('../../shared/second-factor/step-up.service');
  return injector.get(StepUpService).ask();
}

/** Global reaction to the error; true when the user has already been told (banner or redirect). */
function handleGlobally(apiError: ApiError, req: HttpRequest<unknown>, deps: Deps): boolean {
  const { errorService, router, link, reporter, session } = deps;

  // server failures and unreachable server: worth knowing even if the user doesn't tell us
  if (apiError.status === 0 || apiError.status >= 500) {
    reporter.report({
      kind: 'http',
      message: `${req.method} ${req.url.split('?')[0]} -> ${apiError.code}`,
      status: apiError.status,
      traceId: apiError.traceId,
    });
  }

  if (req.context.get(HANDLES_ERRORS_LOCALLY)) return false;

  switch (apiError.code) {
    case 'NETWORK_ERROR':
      errorService.set($localize`Cannot reach the server. Check your connection.`);
      return true;

    // Solo la sessione mancante o scaduta porta al login: le credenziali errate
    // restano sulla pagina di login, che mostra il proprio messaggio.
    case 'AUTHENTICATION_REQUIRED':
      if (!SILENT_401_URLS.some(url => req.url.includes(url)) && !router.url.startsWith('/login')) {
        // the session is gone on the backend: forget the cached user too, otherwise the
        // guest guard on /login would send the user straight back to the (stale) home
        session.clear();
        const returnUrl = router.url === '/' ? null : safeReturnUrl(link.returnUrl(router.url));
        router.navigateByUrl(router.createUrlTree(['/login'], { queryParams: returnUrl ? { returnUrl } : {} }));
        return true;
      }
      return false;

    // arriva qui solo se anche il tentativo con il token nuovo e' stato rifiutato
    case 'CSRF_TOKEN_INVALID':
      errorService.set(messageForCode('CSRF_TOKEN_INVALID'));
      return true;

    // someone else saved the same item first: what is on screen is stale
    case 'CONCURRENT_MODIFICATION':
      errorService.set(messageForCode('CONCURRENT_MODIFICATION'), { label: $localize`Reload`, run: () => location.reload() });
      return true;

    case 'ACCESS_DENIED':
      errorService.set(messageForCode('ACCESS_DENIED'));
      return true;

    // the proof has expired or the factor has been reset: the session no longer acts as ADMIN.
    // Read it again (the guards decide on it), then ask for the second step and come back here
    case 'SECOND_FACTOR_REQUIRED':
    case 'SECOND_FACTOR_SETUP_REQUIRED': {
      const returnUrl = safeReturnUrl(router.url);
      void session.refresh().then(() =>
        router.navigate([SECOND_FACTOR_URL], { queryParams: returnUrl ? { returnUrl } : {} }));
      return true;
    }

    case 'TOO_MANY_REQUESTS':
      errorService.set(messageForCode('TOO_MANY_REQUESTS'));
      return true;

    default:
      if (apiError.status >= 500) {
        errorService.set(withReference(apiError.message, apiError.traceId));
        return true;
      }
      return false;
  }
}

/** Ritardo del ritentativo, o l'errore stesso se la richiesta non va ritentata. */
function retryAfter(req: HttpRequest<unknown>, err: unknown): Observable<unknown> {
  if (!(err instanceof HttpErrorResponse) || err.status !== 503 || !IDEMPOTENT_METHODS.includes(req.method))
    return throwError(() => err);
  const delay = retryAfterMs(err.headers.get('Retry-After'));
  return delay === null ? throwError(() => err) : timer(delay);
}

/** Retry-After in secondi o come data HTTP; null se manca, non e' valido o supera il tetto. */
export function retryAfterMs(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const ms = /^\d+$/.test(value.trim()) ? Number(value.trim()) * 1000 : Date.parse(value) - now;
  if (Number.isNaN(ms) || ms > MAX_RETRY_AFTER_MS) return null;
  return Math.max(ms, 0);
}

function copyContext(source: HttpContext): HttpContext {
  const copy = new HttpContext();
  for (const token of source.keys()) copy.set(token, source.get(token));
  return copy;
}

function toApiError(err: HttpErrorResponse, req: HttpRequest<unknown>): ApiError {
  if (err.status === 0) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      title: $localize`Network error`,
      message: messageForCode('NETWORK_ERROR'),
      path: req.url
    };
  }

  const body = parsedBody(err.error);
  if (isProblemDetail(body)) {
    const problem = body;
    const code = problem.code ?? codeFromStatus(problem.status);
    // only the generic title of the code (always for 401, 403, 5xx): the translated text instead
    const generic = !problem.detail || problem.detail === problem.title;
    return {
      status: problem.status,
      code,
      title: problem.title ?? err.statusText,
      message: generic ? messageForCode(code) : problem.detail!,
      path: problem.instance ?? req.url,
      traceId: problem.traceId ?? err.headers.get('X-Request-Id') ?? undefined,
      timestamp: problem.timestamp,
      errors: problem.errors
    };
  }

  // Corpo non RFC 9457 (es. proxy o server non raggiungibile dietro un gateway)
  const code = codeFromStatus(err.status);
  return {
    status: err.status,
    code,
    title: err.statusText || 'Error',
    message: messageForCode(code),
    path: req.url,
    traceId: err.headers.get('X-Request-Id') ?? undefined
  };
}

/**
 * A request made with responseType 'text' (or 'blob') gets its error body in that form too: the
 * problem detail is then a JSON string, which would otherwise lose its code.
 */
function parsedBody(body: unknown): unknown {
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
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
