import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';

import { landingUrl, SessionUser } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  function run(user: SessionUser | null, unknown = false): Promise<unknown> {
    const store = { load: () => Promise.resolve(user), unknown: () => unknown, home: () => landingUrl(user) };
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: SessionStore, useValue: store }] });
    const guard = roleGuard('ROLE_STUDENT');
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url: '/study_plan/read' } as RouterStateSnapshot),
    ) as Promise<unknown>;
  }

  it('lets the right active role through', async () => {
    expect(await run({ username: 's', roles: ['ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' })).toBe(true);
    expect(await run({ username: 's', roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' })).toBe(true);
  });

  it('sends visitors to sign in, remembering the page', async () => {
    const result = (await run(null)) as UrlTree;
    expect(result.toString()).toBe('/login?returnUrl=%2Fstudy_plan%2Fread');
  });

  it('sends other active roles to their own home', async () => {
    const result = (await run({ username: 'a', roles: ['ROLE_ADMIN'], activeRole: 'ROLE_ADMIN' })) as UrlTree;
    expect(result.toString()).toBe('/user_admin/admin-home');
  });

  it('does not let a held but inactive role through', async () => {
    const result = (await run({ username: 'a', roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: 'ROLE_ADMIN' })) as UrlTree;
    expect(result.toString()).toBe('/user_admin/admin-home');
  });

  it('sends accounts without an active role to choose one, remembering the page', async () => {
    const result = (await run({ username: 'a', roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: null })) as UrlTree;
    expect(result.toString()).toBe('/choose-role?returnUrl=%2Fstudy_plan%2Fread');
  });
});
