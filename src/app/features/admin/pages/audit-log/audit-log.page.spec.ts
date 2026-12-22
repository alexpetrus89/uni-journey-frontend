import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AuditLogPage } from './audit-log.page';

const EVENT = {
  id: 'a1', occurredAt: '2026-12-07T09:00:00Z', actor: 'admin@example.com', actorRole: 'ADMIN',
  action: 'UNLOCK_ACCOUNT', targetType: 'ACCOUNT', targetId: 'u-1', outcome: 'FAILURE',
  errorCode: 'SELF_ACTION_FORBIDDEN', clientIp: '203.0.113.7', details: { role: 'STUDENT' },
};

describe('AuditLogPage', () => {
  async function render(links: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(AuditLogPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/audit-events/actions').flush(['SIGN_IN', 'UNLOCK_ACCOUNT']);
    http.expectOne((r) => r.url === '/api/v1/audit-events').flush({
      _embedded: { auditEvents: [EVENT] }, page: { size: 25, totalElements: 26, totalPages: 2, number: 0 }, _links: links,
    });
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  it('shows who did what, on what, the outcome and the error code', async () => {
    const { page } = await render();

    const row = page.querySelector('.list > li')!.textContent!;
    expect(row).toContain('admin@example.com');
    expect(row).toContain('Unlock account');
    expect(row).toContain('u-1');
    expect(row).toContain('Refused');
    expect(row).toContain('SELF_ACTION_FORBIDDEN');
    expect(row).toContain('role: STUDENT');
    expect(row).toContain('203.0.113.7');
  });

  it('sends the filters as query parameters on search', async () => {
    const { http, page } = await render();

    const actor = page.querySelector('#actor') as HTMLInputElement;
    actor.value = 'admin';
    actor.dispatchEvent(new Event('input'));
    const outcome = page.querySelector('#outcome') as HTMLSelectElement;
    outcome.value = 'FAILURE';
    outcome.dispatchEvent(new Event('change'));
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    TestBed.tick();

    const req = http.expectOne((r) => r.url === '/api/v1/audit-events');
    expect(req.request.params.get('actor')).toBe('admin');
    expect(req.request.params.get('outcome')).toBe('FAILURE');
    expect(req.request.params.get('page')).toBe('0');
  });

  it('turns the page through the templated link of the backend', async () => {
    const { fixture, http, page } = await render({ next: { href: 'http://h/api/v1/audit-events?page=1&size=25{&actor,action}', templated: true } });

    [...page.querySelectorAll('button')].find((b) => b.textContent.includes('Older'))!.click();
    fixture.detectChanges();

    http.expectOne('/api/v1/audit-events?page=1&size=25');
  });
});
