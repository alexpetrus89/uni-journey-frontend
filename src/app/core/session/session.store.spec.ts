import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { SessionStore } from './session.store';

describe('SessionStore', () => {
  let store: SessionStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the user once and derives the role home', async () => {
    const first = store.load();
    const second = store.load();
    http.expectOne('/api/v1/auth/me').flush({ username: 'ada@uni.it', role: 'ROLE_PROFESSOR' });

    expect(await first).toEqual({ username: 'ada@uni.it', role: 'ROLE_PROFESSOR' });
    expect(await second).toBe(await first);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.home()).toBe('/user_professor/professor-home');
    expect(store.hasRole('ROLE_ADMIN')).toBe(false);
  });

  it('treats a 401 as signed out', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(await user).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.home()).toBe('/home');
  });

  it('signs in without leaving the app', async () => {
    const login = store.login({ username: 'ada@uni.it', password: 'x' });
    http.expectOne('/api/v1/auth/login').flush({ username: 'ada@uni.it', role: 'ROLE_ADMIN' });

    expect(await login).toEqual({ username: 'ada@uni.it', role: 'ROLE_ADMIN' });
    expect(store.home()).toBe('/user_admin/admin-home');
    expect(await store.load()).toEqual({ username: 'ada@uni.it', role: 'ROLE_ADMIN' });
  });

  it('forgets the user on logout', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush({ username: 'bob@uni.it', role: 'ROLE_STUDENT' });
    await user;

    const done = store.logout();
    http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush(null);
    await done;

    expect(store.user()).toBeNull();
    expect(await store.load()).toBeNull();
  });
});
