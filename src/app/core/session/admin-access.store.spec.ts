import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AdminAccess, allows } from './admin-access.model';
import { AdminAccessStore } from './admin-access.store';
import { SessionUser } from './session.model';
import { SessionStore } from './session.store';

const ADMIN: SessionUser = { username: 'ops@unijourney.test', roles: ['ROLE_ADMIN'], activeRole: 'ROLE_ADMIN' };
const STUDENT: SessionUser = { username: 'stu@unijourney.test', roles: ['ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' };
const LIMITED: AdminAccess = { accountId: 'a-2', superAdmin: false, permissions: ['STUDENTS', 'SERVER'], superAdminAccountId: null };
const SUPER: AdminAccess = { accountId: 'a-1', superAdmin: true, permissions: [], superAdminAccountId: 'a-1' };

describe('admin access', () => {
  it('allows the granted panels, and everything to the super admin', () => {
    expect(allows(LIMITED, 'STUDENTS')).toBe(true);
    expect(allows(LIMITED, 'AUDIT_LOG')).toBe(false);
    expect(allows(LIMITED, 'SUPER')).toBe(false);
    expect(allows(SUPER, 'AUDIT_LOG')).toBe(true);
    expect(allows(SUPER, 'SUPER')).toBe(true);
    expect(allows(null, 'STUDENTS')).toBe(false);
  });

  describe('AdminAccessStore', () => {
    let session: SessionStore;
    let store: AdminAccessStore;
    let http: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
      session = TestBed.inject(SessionStore);
      store = TestBed.inject(AdminAccessStore);
      http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    async function signIn(user: SessionUser): Promise<void> {
      const load = session.load();
      http.expectOne('/api/v1/auth/me').flush(user);
      await load;
    }

    it('loads the access of an admin session once', async () => {
      await signIn(ADMIN);
      const first = store.load();
      const second = store.load();
      http.expectOne('/api/v1/me/admin-access').flush(LIMITED);

      expect(await first).toEqual(LIMITED);
      expect(await second).toEqual(LIMITED);
      expect(store.can('SERVER')).toBe(true);
      expect(store.can('MONITORING')).toBe(false);
      expect(store.isSuperAdmin()).toBe(false);
    });

    it('asks nothing outside the admin role', async () => {
      await signIn(STUDENT);
      const access = await store.load();

      expect(access.permissions).toEqual([]);
      expect(store.can('STUDENTS')).toBe(false);
      http.expectNone('/api/v1/me/admin-access');
    });

    it('treats a failed request as no access', async () => {
      await signIn(ADMIN);
      const access = store.load();
      http.expectOne('/api/v1/me/admin-access').flush(null, { status: 500, statusText: 'Error' });

      expect((await access).superAdmin).toBe(false);
      expect(store.can('STUDENTS')).toBe(false);
    });
  });
});
