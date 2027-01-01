import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { RegulationsPage } from './regulations.page';

const URL = '/api/v1/regulations';
const href = (path: string) => ({ href: `http://h${URL}${path}` });
const VALUES = {
  firstSemesterEnd: '01-08', secondSemesterEnd: '06-11', secondYearEntryCfu: 18, thirdYearEntryCfu: 42, yearCfuTolerance: 6,
  bachelorFreeChoiceCfu: 12, masterFreeChoiceCfu: 8, bachelorMaxExams: 20, masterMaxExams: 12, singleCycleFreeChoiceCfu: 8, singleCycleMaxExams: 30,
  internshipRequired: true, moduleValidityYears: 1,
};
const CURRENT = { ...VALUES, firstYear: 2000, academicYear: '2000/2001', state: 'IN_FORCE', version: 0 };
const NEXT = {
  ...VALUES, moduleValidityYears: 2, firstYear: 2090, academicYear: '2090/2091', state: 'TO_COME', version: 3,
  _links: { edit: href('/2090'), delete: href('/2090') },
};
const all = (...regulations: object[]) => ({ _embedded: { regulations }, _links: { 'add-regulation': href('') } });

describe('RegulationsPage', () => {
  async function render(...regulations: object[]) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(RegulationsPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne(URL).flush(all(...regulations));
    await settle();

    const text = () => page.textContent.replace(/\s+/g, ' ');
    const click = async (label: string) => {
      [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label)!.click();
      await settle();
    };
    const write = (id: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    return { http, page, settle, text, click, write };
  }

  it('offers no change of the one in force', async () => {
    const { page, text } = await render(CURRENT);

    expect(text()).toContain('From 2000/2001');
    expect(text()).toContain('January 8');
    expect([...page.querySelectorAll('button')].map((b) => b.textContent.trim())).toEqual(['New regulation']);
  });

  it('starts a new one from the latest', async () => {
    const { http, settle, text, click, write } = await render(NEXT, CURRENT);

    await click('New regulation');
    write('bachelorMaxExams', '19');
    await click('Save the regulation');
    const call = http.expectOne(URL);
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual({ ...VALUES, moduleValidityYears: 2, bachelorMaxExams: 19, firstYear: 2091 });
    call.flush(all({ ...NEXT, firstYear: 2091, academicYear: '2091/2092' }, NEXT, CURRENT));
    await settle();

    expect(text()).toContain('From 2091/2092');
  });

  it('changes one still to begin on top of the version read', async () => {
    const { http, page, settle, text, click, write } = await render(NEXT, CURRENT);

    await click('Change the regulation from 2090/2091');
    expect(page.querySelector<HTMLInputElement>('#firstYear')!.disabled).toBe(true);
    write('yearCfuTolerance', '9');
    await click('Save the regulation');
    const call = http.expectOne(`${URL}/2090`);
    expect(call.request.body).toMatchObject({ yearCfuTolerance: 9, version: 3 });
    call.flush({ error: 'STATE_CONFLICT' }, { status: 409, statusText: 'Conflict' });
    await settle();

    expect(text()).toContain('already begun');
  });

  it('refuses what is outside the limits without asking the backend', async () => {
    const { http, text, click, write } = await render(CURRENT);

    await click('New regulation');
    write('bachelorMaxExams', '21');
    await click('Save the regulation');
    expect(text()).toContain('outside their limits');

    write('bachelorMaxExams', '20');
    write('thirdYearEntryCfu', '18');
    await click('Save the regulation');
    expect(text()).toContain('more CFU than the second');
    http.expectNone({ method: 'POST', url: URL });
  });

  it('deletes one still to begin', async () => {
    const { http, settle, text, click } = await render(NEXT, CURRENT);

    await click('Delete the regulation from 2090/2091');
    const call = http.expectOne(`${URL}/2090`);
    expect(call.request.method).toBe('DELETE');
    call.flush(all(CURRENT));
    await settle();

    expect(text()).not.toContain('2090/2091');
  });
});
