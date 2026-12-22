import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import { AccountView } from '../../models/account.model';
import { AccountDetailPage } from './account-detail.page';

const BASE = 'http://localhost:8080/api/v1/accounts/u-1';

function account(locked: boolean): AccountView {
  return {
    id: 'u-1', username: 'mario.rossi@example.com', firstName: 'Mario', lastName: 'Rossi', taxCode: 'RSSMRA80E15H501Z',
    roles: ['ROLE_STUDENT'], student: { register: '100001', degreeCourse: 'INGEGNERIA INFORMATICA' },
    security: { locked, failedLoginAttempts: locked ? 5 : 0, lastFailedLogin: null, passwordExpiresOn: '2027-03-01', passwordExpired: false },
    _links: {
      self: { href: BASE },
      'set-password': { href: `${BASE}/password` },
      ...(locked ? { unlock: { href: `${BASE}/unlock` } } : {}),
    },
  };
}

describe('AccountDetailPage sign-in panel', () => {
  async function render(view: AccountView) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: CatalogService, useValue: { getCatalog: () => of([]) } }],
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

  it('shows the lock and offers unlock and a new password', async () => {
    const { page } = await render(account(true));

    expect(page.textContent).toContain('Locked');
    expect(buttons(page)).toEqual(['Unlock account', 'Set a new password']);
  });

  it('offers no unlock on an account that can sign in', async () => {
    const { page } = await render(account(false));

    expect(page.textContent).toContain('Can sign in');
    expect(buttons(page)).toEqual(['Set a new password']);
  });

  it('sends the new password with PUT on the set-password link', async () => {
    const { fixture, http, page } = await render(account(true));
    (page.querySelectorAll('section[aria-labelledby="security-title"] button')[1] as HTMLButtonElement).click();
    fixture.detectChanges();

    for (const id of ['new-password', 'confirm-password']) {
      const input = page.querySelector(`#${id}`) as HTMLInputElement;
      input.value = 'N3w!Password-2026';
      input.dispatchEvent(new Event('input'));
    }
    fixture.detectChanges();
    (page.querySelector('form[aria-label="Set a new password"]') as HTMLFormElement).dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/v1/accounts/u-1/password');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ password: 'N3w!Password-2026' });
  });

  it('offers the profile actions the backend links, ADMIN included', async () => {
    const base = account(false);
    const { page } = await render({ ...base, _links: { ...base._links, 'add-profile-admin': { href: `${BASE}/profiles/ADMIN` } } });
    const actions = () => [...page.querySelectorAll('button')].filter((b) => b.textContent.includes('Add'));

    expect(actions()).toHaveLength(1);
  });
});
