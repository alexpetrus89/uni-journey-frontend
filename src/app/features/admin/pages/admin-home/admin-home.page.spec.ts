import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AdminAccess, AdminPermission, AdminRequirement, allows } from '../../../../core/session/admin-access.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { AdminHomePage } from './admin-home.page';

describe('AdminHomePage', () => {
  /** Renders the home for an ordinary admin; answers every call with `bodies[url]`, else 500. Returns the text and the addresses asked. */
  async function render(permissions: AdminPermission[], bodies: Record<string, object> = {}) {
    const access: AdminAccess = { accountId: 'a-1', superAdmin: false, permissions, superAdminAccountId: 's-1' };
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), {
        provide: AdminAccessStore,
        useValue: { access: signal(access), isSuperAdmin: signal(false), can: (r: AdminRequirement) => allows(access, r) },
      }],
    });
    const fixture = TestBed.createComponent(AdminHomePage);
    fixture.detectChanges();
    const calls = TestBed.inject(HttpTestingController).match(() => true);
    for (const call of calls) {
      const body = bodies[call.request.url];
      if (body) call.flush(body);
      else call.flush(null, { status: 500, statusText: 'Error' });
    }
    await fixture.whenStable();
    fixture.detectChanges();
    return { text: (fixture.nativeElement as HTMLElement).textContent.replace(/\s+/g, ' '), urls: calls.map((c) => c.request.url) };
  }

  it('counts the locked accounts and shows the latest activity', async () => {
    const event = { id: 'e-1', occurredAt: '2026-12-22T10:00:00Z', actor: 'ops@unijourney.test', action: 'UNLOCK_ACCOUNT', outcome: 'FAILURE', details: {} };
    const { text } = await render(['ACCOUNTS', 'AUDIT_LOG'], {
      '/api/v1/accounts/locked': { _embedded: { lockedAccounts: [{ id: '1' }, { id: '2' }] } },
      '/api/v1/audit-events': { _embedded: { auditEvents: [event] }, page: { totalElements: 1 } },
    });

    expect(text).toMatch(/2\s*Locked accounts/);
    expect(text).toContain('Unlock account');
    expect(text).toContain('Refused');
  });

  it('neither shows nor asks for the panels the admin may not open', async () => {
    const { text, urls } = await render(['STUDENTS']);

    expect(text).not.toContain('To check');
    expect(text).not.toContain('Latest activity');
    expect(urls.filter((url) => /locked|blocked|audit/.test(url))).toEqual([]);
  });

  it('a number that cannot be loaded is not shown as zero', async () => {
    const { text } = await render(['ACCOUNTS']);

    expect(text).toContain("The number couldn't be loaded");
    expect(text).not.toMatch(/0\s*Locked accounts/);
  });
});
