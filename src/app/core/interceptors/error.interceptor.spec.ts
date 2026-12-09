import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { ApiError } from '../models/error/api-error.model';
import { ErrorService } from '../services/error/error.service';
import { SessionStore } from '../session/session.store';
import { errorInterceptor } from './error.interceptor';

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
});
