import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ClientErrorReporter } from './client-error-reporter.service';

describe('ClientErrorReporter', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return { reporter: TestBed.inject(ClientErrorReporter), http: TestBed.inject(HttpTestingController) };
  }

  it('posts the report with the page path only', () => {
    const { reporter, http } = setup();

    reporter.report({ kind: 'http', message: 'GET /api/v1/x -> INTERNAL_ERROR', status: 500, traceId: 'abc' });

    const req = http.expectOne('/api/v1/client-errors');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toMatchObject({ kind: 'http', status: 500, traceId: 'abc', url: location.pathname });
  });

  it('reports the same message once per minute', () => {
    const { reporter, http } = setup();

    reporter.report({ kind: 'error', message: 'TypeError: boom' });
    reporter.report({ kind: 'error', message: 'TypeError: boom' });

    expect(http.match('/api/v1/client-errors').length).toBe(1);
  });

  it('stops after twenty reports per page load', () => {
    const { reporter, http } = setup();

    for (let i = 0; i < 30; i++) reporter.report({ kind: 'error', message: `error ${i}` });

    expect(http.match('/api/v1/client-errors').length).toBe(20);
  });
});
