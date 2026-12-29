import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { LockedAccountsPage } from './locked-accounts.page';

const BASE = 'http://localhost:8080/api/v1/accounts/u-1';

function lockedItem(unlockable: boolean) {
  return {
    id: 'u-1', username: 'mario.rossi@example.com', firstName: 'Mario', lastName: 'Rossi',
    roles: ['ROLE_STUDENT'], failedLoginAttempts: 5, lastFailedLogin: '2026-12-03T09:00:00Z', lockedUntil: '2026-12-03T09:01:00Z',
    _links: { account: { href: BASE }, ...(unlockable ? { unlock: { href: `${BASE}/unlock` } } : {}) },
  };
}

describe('LockedAccountsPage', () => {
  async function render(items: unknown[]) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(LockedAccountsPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/accounts/locked').flush({ _embedded: { lockedAccounts: items } });
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  it('lists locked accounts with a link to the account', async () => {
    const { page } = await render([lockedItem(true)]);

    expect(page.textContent).toContain('Mario Rossi');
    expect(page.textContent).toContain('Student');
    expect(page.querySelector('a[href="/user_admin/accounts/u-1"]')).not.toBeNull();
  });

  it('says when the lock ends, if it ends by itself', async () => {
    const { page } = await render([lockedItem(true), { ...lockedItem(true), id: 'u-2', lockedUntil: null }]);
    const rows = [...page.querySelectorAll('li')].map((li) => li.textContent);

    expect(rows[0]).toMatch(/Locked until .*2026/);
    expect(rows[1]).toContain('Locked until the password is reset or you unlock it');
  });

  it('unlocks through the unlock link and drops the row', async () => {
    const { fixture, http, page } = await render([lockedItem(true)]);

    (page.querySelector('button.btn--primary') as HTMLButtonElement).click();
    await fixture.whenStable();
    const req = http.expectOne('/api/v1/accounts/u-1/unlock');
    expect(req.request.method).toBe('POST');
    req.flush({});
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('No locked accounts');
  });

  it('offers no unlock button without the link', async () => {
    const { page } = await render([lockedItem(false)]);

    expect(page.querySelector('button.btn--primary')).toBeNull();
  });
});
