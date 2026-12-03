import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';

import { landingUrl, SessionUser } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleChoiceGuard } from './role-choice.guard';

function run(guard: CanActivateFn, user: SessionUser | null, url = '/somewhere'): Promise<unknown> {
  const store = { load: () => Promise.resolve(user), home: () => landingUrl(user) };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: SessionStore, useValue: store }] });
  return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)) as Promise<unknown>;
}

const MULTI_NONE: SessionUser = { username: 'm', roles: ['ROLE_PROFESSOR', 'ROLE_STUDENT'], activeRole: null };
const MULTI_PROF: SessionUser = { username: 'm', roles: ['ROLE_PROFESSOR', 'ROLE_STUDENT'], activeRole: 'ROLE_PROFESSOR' };
const SINGLE: SessionUser = { username: 's', roles: ['ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' };

describe('authGuard', () => {
  it('lets any signed-in account through, even without an active role', async () => {
    expect(await run(authGuard, MULTI_NONE)).toBe(true);
  });

  it('sends visitors to sign in', async () => {
    expect(((await run(authGuard, null, '/account/become-student')) as UrlTree).toString()).toBe(
      '/login?returnUrl=%2Faccount%2Fbecome-student',
    );
  });
});

describe('guestGuard', () => {
  it('lets visitors through', async () => {
    expect(await run(guestGuard, null)).toBe(true);
  });

  it('sends signed-in users to their home or to the role choice', async () => {
    expect(((await run(guestGuard, SINGLE)) as UrlTree).toString()).toBe('/user_student/student-home');
    expect(((await run(guestGuard, MULTI_NONE)) as UrlTree).toString()).toBe('/choose-role');
  });
});

describe('roleChoiceGuard', () => {
  it('lets accounts without an active role choose', async () => {
    expect(await run(roleChoiceGuard, MULTI_NONE)).toBe(true);
  });

  it('lets accounts with several roles switch', async () => {
    expect(await run(roleChoiceGuard, MULTI_PROF)).toBe(true);
  });

  it('sends single-role accounts home and visitors to sign in', async () => {
    expect(((await run(roleChoiceGuard, SINGLE)) as UrlTree).toString()).toBe('/user_student/student-home');
    expect(((await run(roleChoiceGuard, null, '/choose-role')) as UrlTree).toString()).toBe('/login?returnUrl=%2Fchoose-role');
  });
});
