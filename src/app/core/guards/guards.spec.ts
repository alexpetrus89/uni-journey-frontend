import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, provideRouter, RedirectCommand, RouterStateSnapshot, UrlTree } from '@angular/router';

import { landingUrl, SessionUser } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';
import { roleChoiceGuard } from './role-choice.guard';
import { roleGuard } from './role.guard';

function run(guard: CanActivateFn, user: SessionUser | null, url = '/somewhere', unknown = false): Promise<unknown> {
  const store = { load: () => Promise.resolve(user), unknown: () => unknown, home: () => landingUrl(user) };
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: SessionStore, useValue: store }] });
  return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot)) as Promise<unknown>;
}

const MULTI_NONE: SessionUser = { username: 'm', roles: ['ROLE_PROFESSOR', 'ROLE_STUDENT'], activeRole: null };
const MULTI_PROF: SessionUser = { username: 'm', roles: ['ROLE_PROFESSOR', 'ROLE_STUDENT'], activeRole: 'ROLE_PROFESSOR' };
const SINGLE: SessionUser = { username: 's', roles: ['ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' };

describe('when the backend cannot say who is signed in', () => {
  it('protected pages offer to try again instead of the sign-in page', async () => {
    for (const guard of [authGuard, roleChoiceGuard, roleGuard('ROLE_STUDENT')]) {
      const result = (await run(guard, null, '/study_plan/read', true)) as RedirectCommand;
      expect(result).toBeInstanceOf(RedirectCommand);
      expect(result.redirectTo.toString()).toBe('/session-unavailable?returnUrl=%2Fstudy_plan%2Fread');
      expect(result.navigationBehaviorOptions?.skipLocationChange).toBe(true);
    }
  });

  it('the sign-in page stays reachable', async () => {
    expect(await run(guestGuard, null, '/login', true)).toBe(true);
  });
});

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
