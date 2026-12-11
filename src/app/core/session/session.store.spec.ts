import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { SessionUser } from './session.model';
import { SessionStore } from './session.store';

const PROFESSOR: SessionUser = { username: 'ada@uni.it', roles: ['ROLE_PROFESSOR'], activeRole: 'ROLE_PROFESSOR' };
const MULTI: SessionUser = { username: 'eve@uni.it', roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: null };

describe('SessionStore', () => {
  let store: SessionStore;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the user once and derives the home of the active role', async () => {
    const first = store.load();
    const second = store.load();
    http.expectOne('/api/v1/auth/me').flush(PROFESSOR);

    expect(await first).toEqual(PROFESSOR);
    expect(await second).toBe(await first);
    expect(store.isAuthenticated()).toBe(true);
    expect(store.activeRole()).toBe('ROLE_PROFESSOR');
    expect(store.home()).toBe('/user_professor/professor-home');
    expect(store.hasRole('ROLE_ADMIN')).toBe(false);
    expect(store.hasSeveralRoles()).toBe(false);
    expect(store.needsRoleChoice()).toBe(false);
  });

  it('treats a 401 as signed out', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(await user).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.roles()).toEqual([]);
    expect(store.home()).toBe('/home');
  });

  it('forgets an expired session without calling the backend', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush(PROFESSOR);
    await user;

    store.clear();

    expect(store.isAuthenticated()).toBe(false);
    expect(await store.load()).toBeNull();
    http.expectNone('/api/v1/auth/me');
  });

  it('signs in without leaving the app', async () => {
    const admin: SessionUser = { username: 'ada@uni.it', roles: ['ROLE_ADMIN'], activeRole: 'ROLE_ADMIN' };
    const login = store.login({ username: 'ada@uni.it', password: 'x' });
    http.expectOne('/api/v1/auth/login').flush(admin);

    expect(await login).toEqual(admin);
    expect(store.home()).toBe('/user_admin/admin-home');
    expect(await store.load()).toEqual(admin);
  });

  it('asks accounts with several roles and none active to choose one', async () => {
    const login = store.login({ username: 'eve@uni.it', password: 'x' });
    http.expectOne('/api/v1/auth/login').flush(MULTI);
    await login;

    expect(store.needsRoleChoice()).toBe(true);
    expect(store.hasSeveralRoles()).toBe(true);
    expect(store.home()).toBe('/choose-role');
    // holding a role is not acting with it
    expect(store.holdsRole('ROLE_ADMIN')).toBe(true);
    expect(store.hasRole('ROLE_ADMIN')).toBe(false);
  });

  it('switches the active role through PUT /auth/active-role', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush(MULTI);
    await user;

    const switched = store.setActiveRole('ROLE_STUDENT');
    const req = http.expectOne({ method: 'PUT', url: '/api/v1/auth/active-role' });
    expect(req.request.body).toEqual({ role: 'ROLE_STUDENT' });
    req.flush({ ...MULTI, activeRole: 'ROLE_STUDENT' });

    expect((await switched).activeRole).toBe('ROLE_STUDENT');
    expect(store.home()).toBe('/user_student/student-home');
    expect(store.hasRole('ROLE_STUDENT')).toBe(true);
    expect(store.needsRoleChoice()).toBe(false);
    expect((await store.load())?.activeRole).toBe('ROLE_STUDENT');
  });

  it('keeps the current role when the switch is refused', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush(PROFESSOR);
    await user;

    const switched = store.setActiveRole('ROLE_ADMIN');
    http
      .expectOne('/api/v1/auth/active-role')
      .flush({ code: 'ROLE_NOT_GRANTED' }, { status: 403, statusText: 'Forbidden' });

    await expect(switched).rejects.toBeTruthy();
    expect(store.activeRole()).toBe('ROLE_PROFESSOR');
  });

  it('forgets the user on logout', async () => {
    const user = store.load();
    http.expectOne('/api/v1/auth/me').flush({ username: 'bob@uni.it', roles: ['ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' });
    await user;

    const done = store.logout();
    http.expectOne({ method: 'POST', url: '/api/v1/auth/logout' }).flush(null);
    // the logout deleted the XSRF cookie: a new one is fetched for the next sign-in
    (await vi.waitFor(() => http.expectOne({ method: 'GET', url: '/api/v1/csrf' }))).flush({ token: 't' });
    await done;

    expect(store.user()).toBeNull();
    expect(await store.load()).toBeNull();
  });
});
