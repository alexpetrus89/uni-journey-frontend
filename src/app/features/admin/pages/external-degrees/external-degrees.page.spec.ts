import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { ExternalDegreesPage } from './external-degrees.page';

const URL = '/api/v1/students/s-1/external-degree';
const DEGREE = {
  studentId: 's-1', firstName: 'Sanne', lastName: 'de Vries', username: 'sanne.devries@unijourney.test', university: 'Universiteit Utrecht',
  title: 'BSc Informatica', country: 'NL', awardedOn: '2025-07-10', grade: '8', status: 'DECLARED', reasons: null,
  declaredAt: '2026-12-01T10:00:00Z', decidedAt: null, version: 4,
  _links: { approve: { href: `http://h${URL}/verification` }, reject: { href: `http://h${URL}/rejection` } },
};

describe('ExternalDegreesPage', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(ExternalDegreesPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/v1/students/external-degrees').flush({ _embedded: { externalDegrees: [DEGREE] } });
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    await settle();
    const click = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => button.textContent.trim() === label)!.click();
      await settle();
    };
    return { http, page, settle, click };
  }

  it('verifies the version read, and the buttons go away', async () => {
    const { http, page, settle, click } = await render();

    await click('Verified');
    const call = http.expectOne(`${URL}/verification`);
    expect(call.request.body).toEqual({ version: 4 });
    call.flush({ ...DEGREE, status: 'VERIFIED', _links: {} });
    await settle();

    expect(page.querySelectorAll('button')).toHaveLength(0);
  });

  it('rejects only with the reasons, on top of the version read', async () => {
    const { http, page, settle, click } = await render();

    await click('Reject');
    await click('Reject the degree');
    expect(page.textContent).toContain('Write the reasons first.');
    http.expectNone(`${URL}/rejection`);

    const reasons = page.querySelector<HTMLTextAreaElement>('#reasons')!;
    reasons.value = ' No such degree ';
    reasons.dispatchEvent(new Event('input'));
    await click('Reject the degree');
    const call = http.expectOne(`${URL}/rejection`);
    expect(call.request.body).toEqual({ version: 4, reasons: 'No such degree' });
    call.flush({ ...DEGREE, status: 'REJECTED', reasons: 'No such degree', _links: {} });
    await settle();

    expect(page.textContent).toContain('Rejected because: No such degree');
  });
});
