import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { BlockedIpsPage } from './blocked-ips.page';

const BASE = 'http://localhost:8080/api/v1/auth/blocked-ips';

function blocked(ip: string, unblockable = true) {
  return {
    ip, blockedUntil: '2026-12-07T14:30:00Z',
    _links: unblockable ? { unblock: { href: `${BASE}/${ip}/unblock` } } : {},
  };
}

describe('BlockedIpsPage', () => {
  async function render(items: unknown[]) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(BlockedIpsPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/auth/blocked-ips').flush({ _embedded: { blockedIps: items } });
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  it('lists the blocked IPs', async () => {
    const { page } = await render([blocked('10.0.0.7'), blocked('192.168.1.20')]);

    expect(page.textContent).toContain('10.0.0.7');
    expect(page.textContent).toContain('192.168.1.20');
  });

  it('unblocks through the unblock link and drops the row', async () => {
    const { fixture, http, page } = await render([blocked('10.0.0.7')]);

    (page.querySelector('button.btn--primary') as HTMLButtonElement).click();
    await fixture.whenStable();
    const req = http.expectOne('/api/v1/auth/blocked-ips/10.0.0.7/unblock');
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('No blocked IPs');
  });

  it('drops the row when the block had already expired', async () => {
    const { fixture, http, page } = await render([blocked('10.0.0.7')]);

    (page.querySelector('button.btn--primary') as HTMLButtonElement).click();
    await fixture.whenStable();
    http.expectOne('/api/v1/auth/blocked-ips/10.0.0.7/unblock')
      .flush({ code: 'NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('No blocked IPs');
  });

  it('offers no unblock button without the link', async () => {
    const { page } = await render([blocked('10.0.0.7', false)]);

    expect(page.querySelector('button.btn--primary')).toBeNull();
  });
});
