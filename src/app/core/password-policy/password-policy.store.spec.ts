import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API } from '../config/api-endpoints';
import { FALLBACK_PASSWORD_POLICY, PasswordPolicyStore, passwordRules } from './password-policy.store';

describe('PasswordPolicyStore', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));

  it('starts from the fallback and switches to the backend policy', () => {
    const store = TestBed.inject(PasswordPolicyStore);
    const http = TestBed.inject(HttpTestingController);

    expect(store.policy()).toEqual(FALLBACK_PASSWORD_POLICY);
    http.expectOne(API.password.policy).flush({ minLength: 10, maxLength: 20, specialCharacters: '!?' });

    expect(store.policy().minLength).toBe(10);
    expect(store.rules()[0].label).toBe('10 to 20 characters');
    http.verify();
  });

  it('keeps the fallback when the backend fails', () => {
    const store = TestBed.inject(PasswordPolicyStore);
    store.policy();
    TestBed.inject(HttpTestingController).expectOne(API.password.policy).flush('down', { status: 503, statusText: 'Unavailable' });
    expect(store.policy()).toEqual(FALLBACK_PASSWORD_POLICY);
  });
});

describe('passwordRules', () => {
  const rules = passwordRules({ minLength: 12, maxLength: 16, specialCharacters: '!@' });
  const passes = (v: string) => rules.map((r) => r.test(v));

  it('checks both length bounds', () => {
    expect(passes('Abcdefgh1!')[0]).toBe(false);
    expect(passes('Abcdefghij1!')[0]).toBe(true);
    expect(passes('Abcdefghijklmn1!x')[0]).toBe(false);
  });

  it('accepts only the configured special characters', () => {
    expect(passes('Abcdefghij1@')[4]).toBe(true);
    expect(passes('Abcdefghij1#')[4]).toBe(false);
  });
});
