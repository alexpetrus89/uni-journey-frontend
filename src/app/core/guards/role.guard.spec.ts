import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';

import { SessionUser } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  function run(user: SessionUser | null): Promise<unknown> {
    const store = { load: () => Promise.resolve(user), home: () => (user ? '/user_admin/admin-home' : '/home') };
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: SessionStore, useValue: store }] });
    const guard = roleGuard('ROLE_STUDENT');
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url: '/study_plan/read' } as RouterStateSnapshot),
    ) as Promise<unknown>;
  }

  it('lets the right role through', async () => {
    expect(await run({ username: 's', role: 'ROLE_STUDENT' })).toBe(true);
  });

  it('sends visitors to sign in, remembering the page', async () => {
    const result = (await run(null)) as UrlTree;
    expect(result.toString()).toBe('/login?returnUrl=%2Fstudy_plan%2Fread');
  });

  it('sends other roles to their own home', async () => {
    const result = (await run({ username: 'a', role: 'ROLE_ADMIN' })) as UrlTree;
    expect(result.toString()).toBe('/user_admin/admin-home');
  });
});
