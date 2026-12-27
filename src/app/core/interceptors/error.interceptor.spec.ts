import { HttpClient, HttpXsrfTokenExtractor, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiError } from '../models/error/api-error.model';
import { ErrorService } from '../services/error/error.service';
import { SessionStore } from '../session/session.store';
import { HttpContext } from '@angular/common/http';
import { StepUpService } from '../../shared/second-factor/step-up.service';
import { HANDLES_ERRORS_LOCALLY } from './error-context';
import { errorInterceptor, MAX_RETRY_AFTER_MS, retryAfterMs } from './error.interceptor';

describe('errorInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  async function fail(url: string, status: number, body: string | object): Promise<ApiError> {
    const call = firstValueFrom(client.get(url)).catch((e: ApiError) => e);
    http.expectOne(url).flush(body, { status, statusText: 'x' });
    return (await call) as ApiError;
  }

  it('turns a ProblemDetail into an ApiError with the backend code and field errors', async () => {
    const error = await fail('/api/v1/x', 400, {
      status: 400, title: 'Bad Request', detail: 'Check the fields', code: 'VALIDATION_FAILED', errors: { zip: 'Invalid' },
    });
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED', message: 'Check the fields', errors: { zip: 'Invalid' } });
  });

  it('derives the code from the status when the body is not a ProblemDetail', async () => {
    const error = await fail('/api/v1/y', 409, 'conflict');
    expect(error.code).toBe('STATE_CONFLICT');
  });

  it('shows a global message for server errors, with the trace reference', async () => {
    await fail('/api/v1/z', 500, { status: 500, title: 'Error', detail: 'Unexpected error', traceId: 'abcdef123456' });
    expect(TestBed.inject(ErrorService).currentError()).toBe('Unexpected error (ref: abcdef12)');
  });

  it('sends an expired session to the sign-in page, but not the session probe', async () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    await fail('/api/v1/auth/me', 401, { status: 401, code: 'AUTHENTICATION_REQUIRED', title: 'x' });
    expect(navigate).not.toHaveBeenCalled();

    await fail('/api/v1/study-plan', 401, { status: 401, code: 'AUTHENTICATION_REQUIRED', title: 'x' });
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate.mock.calls[0][0].toString()).toBe('/login');
  });

  it('forgets the cached user on an expired session and remembers the page', async () => {
    const router = TestBed.inject(Router);
    const session = TestBed.inject(SessionStore);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/study_plan/read');
    const clear = vi.spyOn(session, 'clear');

    await fail('/api/v1/study-plan', 401, { status: 401, code: 'AUTHENTICATION_REQUIRED', title: 'x' });

    expect(clear).toHaveBeenCalled();
    expect(session.user()).toBeNull();
    expect(navigate.mock.calls[0][0].toString()).toBe('/login?returnUrl=%2Fstudy_plan%2Fread');
  });
  it('renews the CSRF token and repeats the request once', async () => {
    const call = firstValueFrom(client.post('/api/v1/appeals/7/booking', {}));
    http.expectOne('/api/v1/appeals/7/booking')
      .flush({ status: 403, code: 'CSRF_TOKEN_INVALID', title: 'x' }, { status: 403, statusText: 'x' });
    http.expectOne('/api/v1/csrf').flush({ token: 't' });
    http.expectOne('/api/v1/appeals/7/booking').flush({ ok: true });

    await expect(call).resolves.toEqual({ ok: true });
    expect(TestBed.inject(ErrorService).currentError()).toBeNull();
  });

  it('asks for a new code before a critical action, then repeats it once', async () => {
    const ask = vi.spyOn(TestBed.inject(StepUpService), 'ask').mockResolvedValue(true);
    const call = firstValueFrom(client.post('/api/v1/system/restart', { pin: '123456' }));
    const refusal = { status: 403, code: 'SECOND_FACTOR_STEP_UP', title: 'x' };
    http.expectOne('/api/v1/system/restart').flush(refusal, { status: 403, statusText: 'x' });
    const repeated = await vi.waitFor(() => http.expectOne('/api/v1/system/restart'));
    expect(repeated.request.body).toEqual({ pin: '123456' });
    repeated.flush(refusal, { status: 403, statusText: 'x' });

    await expect(call).rejects.toMatchObject({ code: 'SECOND_FACTOR_STEP_UP' });
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('leaves a cancelled critical action to the page, saying that nothing was done', async () => {
    vi.spyOn(TestBed.inject(StepUpService), 'ask').mockResolvedValue(false);
    const error = await fail('/api/v1/admins/7', 403, { status: 403, code: 'SECOND_FACTOR_STEP_UP', title: 'x' });

    expect(error.message).toContain('Nothing was done');
    expect(error.shownGlobally).toBeFalsy();
    http.verify();
  });

  it('reads the problem detail of a request made with responseType text', async () => {
    const call = firstValueFrom(client.post('/api/v1/system/restart', { pin: '000000' }, {
      responseType: 'text',
      context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true),
    }));
    http.expectOne('/api/v1/system/restart').flush(
      JSON.stringify({ status: 403, code: 'SYSTEM_PIN_INVALID', title: 'Wrong system PIN' }),
      { status: 403, statusText: 'Forbidden' });

    await expect(call).rejects.toMatchObject({ status: 403, code: 'SYSTEM_PIN_INVALID' });
  });

  it('sends the renewed token on the repeated request', async () => {
    // no cookie after the logout; the renewal sets it
    let cookie: string | null = null;
    vi.spyOn(TestBed.inject(HttpXsrfTokenExtractor), 'getToken').mockImplementation(() => cookie);
    const call = firstValueFrom(client.post('/api/v1/auth/login', {}));
    const first = http.expectOne('/api/v1/auth/login');
    expect(first.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    cookie = 'fresh-token';
    first.flush({ status: 403, code: 'CSRF_TOKEN_INVALID', title: 'x' }, { status: 403, statusText: 'x' });
    http.expectOne('/api/v1/csrf').flush({ token: 'fresh-token' });

    const repeated = http.expectOne('/api/v1/auth/login');
    expect(repeated.request.headers.get('X-XSRF-TOKEN')).toBe('fresh-token');
    repeated.flush({ ok: true });
    await expect(call).resolves.toEqual({ ok: true });
  });

  it('falls back to the token in the renewal body when the cookie cannot be read', async () => {
    vi.spyOn(TestBed.inject(HttpXsrfTokenExtractor), 'getToken').mockReturnValue(null);
    const call = firstValueFrom(client.post('/api/v1/password/forgot', {}));
    http.expectOne('/api/v1/password/forgot')
      .flush({ status: 403, code: 'CSRF_TOKEN_INVALID', title: 'x' }, { status: 403, statusText: 'x' });
    http.expectOne('/api/v1/csrf').flush({ token: 'body-token' });

    const repeated = http.expectOne('/api/v1/password/forgot');
    expect(repeated.request.headers.get('X-XSRF-TOKEN')).toBe('body-token');
    repeated.flush(null, { status: 202, statusText: 'Accepted' });
    await call;
  });

  it('asks to reload when the token is refused again after the renewal', async () => {
    const call = firstValueFrom(client.post('/api/v1/x', {})).catch((e: ApiError) => e);
    const refused = { status: 403, code: 'CSRF_TOKEN_INVALID', title: 'x' };
    http.expectOne('/api/v1/x').flush(refused, { status: 403, statusText: 'x' });
    http.expectOne('/api/v1/csrf').flush({ token: 't' });
    http.expectOne('/api/v1/x').flush(refused, { status: 403, statusText: 'x' });

    expect(((await call) as ApiError).code).toBe('CSRF_TOKEN_INVALID');
    http.expectNone('/api/v1/csrf');
    expect(TestBed.inject(ErrorService).currentError()).toContain('reload');
  });

  it('retries a GET once after the delay asked by Retry-After on a 503', async () => {
    vi.useFakeTimers();
    try {
      const call = firstValueFrom(client.get('/api/v1/courses'));
      http.expectOne('/api/v1/courses').flush(
        { status: 503, code: 'SERVICE_UNAVAILABLE', title: 'x' },
        { status: 503, statusText: 'x', headers: { 'Retry-After': '5' } },
      );
      http.expectNone('/api/v1/courses');
      await vi.advanceTimersByTimeAsync(5000);
      http.expectOne('/api/v1/courses').flush([]);
      await expect(call).resolves.toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('never repeats a POST on a 503', async () => {
    const call = firstValueFrom(client.post('/api/v1/registration', {})).catch((e: ApiError) => e);
    http.expectOne('/api/v1/registration').flush(
      { status: 503, code: 'SERVICE_UNAVAILABLE', title: 'x' },
      { status: 503, statusText: 'x', headers: { 'Retry-After': '1' } },
    );
    expect(((await call) as ApiError).code).toBe('SERVICE_UNAVAILABLE');
    http.expectNone('/api/v1/registration');
  });

  it('reads Retry-After as seconds or as a date, and ignores long or invalid values', () => {
    const now = Date.parse('2026-12-10T12:00:00Z');
    expect(retryAfterMs('5', now)).toBe(5000);
    expect(retryAfterMs('Thu, 10 Dec 2026 12:00:03 GMT', now)).toBe(3000);
    expect(retryAfterMs(String(MAX_RETRY_AFTER_MS / 1000 + 1), now)).toBeNull();
    expect(retryAfterMs('soon', now)).toBeNull();
    expect(retryAfterMs(null, now)).toBeNull();
  });

  it('offers a reload when someone else changed the item first', async () => {
    await fail('/api/v1/study-plan', 409, { status: 409, code: 'CONCURRENT_MODIFICATION', title: 'x', detail: 'Changed' });
    const errors = TestBed.inject(ErrorService);
    expect(errors.currentError()).toContain('Reload the page');
    expect(errors.currentAction()?.label).toBe('Reload');
  });
  it('translates the generic title of a code and marks the error as already shown', async () => {
    const error = await fail('/api/v1/accounts/1/profiles/STUDENT', 503, {
      status: 503, code: 'SERVICE_UNAVAILABLE', title: 'Service temporarily unavailable',
      detail: 'Service temporarily unavailable', traceId: '6f1c2a9b0000',
    });
    expect(error.message).toBe('The service is temporarily unavailable. Try again in a few moments.');
    expect(error.shownGlobally).toBe(true);
    expect(TestBed.inject(ErrorService).currentError())
      .toBe('The service is temporarily unavailable. Try again in a few moments. (ref: 6f1c2a9b)');
  });

  it('keeps a specific backend detail and leaves it to the page', async () => {
    const error = await fail('/api/v1/x', 409, { status: 409, code: 'LAST_PROFILE', title: 'Last', detail: 'Remove the account instead' });
    expect(error.message).toBe('Remove the account instead');
    expect(error.shownGlobally).toBe(false);
    expect(TestBed.inject(ErrorService).currentError()).toBeNull();
  });

  it('shows no banner for a request whose page handles its errors', async () => {
    const call = firstValueFrom(client.post('/api/v1/auth/login', {}, { context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true) }))
      .catch((e: ApiError) => e);
    http.expectOne('/api/v1/auth/login').flush({ status: 429, code: 'TOO_MANY_REQUESTS', title: 'x' }, { status: 429, statusText: 'x' });
    expect(((await call) as ApiError).shownGlobally).toBe(false);
    expect(TestBed.inject(ErrorService).currentError()).toBeNull();
  });
});
