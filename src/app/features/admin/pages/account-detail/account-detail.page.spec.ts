import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { AccountView } from '../../models/account.model';
import { AccountDetailPage } from './account-detail.page';

const BASE = 'http://localhost:8080/api/v1/accounts/u-1';

function account(locked: boolean): AccountView {
  return {
    id: 'u-1', username: 'mario.rossi@example.com', firstName: 'Mario', lastName: 'Rossi', taxCode: 'RSSMRA80E15H501Z',
    roles: ['ROLE_STUDENT'], student: { register: '100001', degreeCourse: 'INGEGNERIA INFORMATICA' },
    security: { locked, lockedUntil: locked ? '2026-12-03T09:01:00Z' : null, failedLoginAttempts: locked ? 5 : 0, lastFailedLogin: null, passwordExpiresOn: '2027-03-01', passwordExpired: false },
    _links: {
      self: { href: BASE },
      'reset-password': { href: `${BASE}/password-reset` },
      ...(locked ? { unlock: { href: `${BASE}/unlock` } } : {}),
    },
  };
}

describe('AccountDetailPage sign-in panel', () => {
  async function render(view: AccountView) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: CatalogService, useValue: { getCatalog: () => of([]) } },
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(AccountDetailPage);
    fixture.componentRef.setInput('id', 'u-1');
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/accounts/u-1').flush(view);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    // The student section embeds the careers panel, which loads the careers of the account.
    http.expectOne((r) => r.url.endsWith('/students/u-1/careers')).flush({ _embedded: { careers: [] }, _links: {} });
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  function buttons(page: HTMLElement): string[] {
    return [...page.querySelectorAll('section[aria-labelledby="security-title"] button')].map((b) => b.textContent!.trim());
  }

  it('shows the lock and offers unlock and a reset link', async () => {
    const { page } = await render(account(true));

    expect(page.textContent).toContain('Locked for now');
    expect(page.textContent).toMatch(/until .*2026/);
    expect(buttons(page)).toEqual(['Unlock account', 'Send a reset link']);
  });

  it('offers no unlock on an account that can sign in', async () => {
    const { page } = await render(account(false));

    expect(page.textContent).toContain('Can sign in');
    expect(buttons(page)).toEqual(['Send a reset link']);
  });

  it('asks for the reset with POST and no password: the holder chooses it from the e-mail', async () => {
    const { fixture, http, page } = await render(account(true));
    (page.querySelectorAll('section[aria-labelledby="security-title"] button')[1] as HTMLButtonElement).click();
    await fixture.whenStable();

    const req = http.expectOne('/api/v1/accounts/u-1/password-reset');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    expect(page.querySelector('input[type="password"]')).toBeNull();
  });

  it('offers the profile actions the backend links, ADMIN included', async () => {
    const base = account(false);
    const { page } = await render({ ...base, _links: { ...base._links, 'add-profile-admin': { href: `${BASE}/profiles/ADMIN` } } });
    const actions = () => [...page.querySelectorAll('button')].filter((b) => b.textContent.includes('Add'));

    expect(actions()).toHaveLength(1);
  });
});
