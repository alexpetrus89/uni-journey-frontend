import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiError } from '../models/error/api-error.model';
import { localErrorMessage } from '../models/error/error-messages';
import { HalClient, HalMethod } from './hal-client.service';

describe('HalClient', () => {
  let hal: HalClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    hal = TestBed.inject(HalClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each<HalMethod>(['GET', 'POST', 'PUT', 'DELETE'])('follows a link with %s on the same origin', (method) => {
    hal.follow({ _links: { act: { href: 'http://backend:8081/api/v1/things/1' } } }, 'act', method).subscribe();
    http.expectOne({ method, url: '/api/v1/things/1' }).flush({});
  });

  it('a missing link calls nothing and gives a text for the user', () => {
    let error: ApiError | undefined;
    hal.follow({ _links: {} }, 'accept', 'POST').subscribe({ error: (err: ApiError) => (error = err) });

    expect(error?.code).toBe('STATE_CONFLICT');
    expect(localErrorMessage(error, 'fallback')).toBe('This action is no longer available. Reload the page to see the current state.');
  });
});
