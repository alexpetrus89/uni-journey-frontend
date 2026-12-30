import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { HeldDuty } from '../../../../core/session/professor-duty.model';
import { ProfessorDutiesStore } from '../../../../core/session/professor-duties.store';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CurriculaPage } from './curricula.page';

const URL = '/api/v1/teaching/curricula';
const link = (path: string) => ({ href: `http://h${URL}/${path}` });
const held = (degreeCourse: string, duty: HeldDuty['duty'] = 'CURRICULA'): HeldDuty => ({ duty, degreeCourseId: degreeCourse, degreeCourse, graduationClass: 'MASTER' });
const published = (id: string, offered: boolean) => ({
  id, name: `Curriculum ${id}`, description: null, cfu: 120, offered, hasDraft: false,
  _links: { revise: link(`${id}/draft`), ...(offered ? { retire: link(`${id}/withdrawal`) } : { offer: link(`${id}/withdrawal`) }) },
});
const desk = (offered: boolean) => ({
  degreeCourse: 'INFORMATICA', graduationClass: 'MASTER', duration: 2, courses: [], curricula: [published('1', offered)],
  drafts: [{ id: '9', name: 'Reti', updatedAt: '2026-12-30T10:00:00Z', revision: false }], _links: { 'create-draft': link('drafts') },
});

describe('CurriculaPage', () => {
  async function render(duties: HeldDuty[]) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ProfessorDutiesStore, useValue: { duties: signal(duties), loading: signal(false), failed: signal(false) } },
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CurriculaPage);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    return {
      http: TestBed.inject(HttpTestingController), page, settle, navigate,
      text: () => page.textContent.replace(/\s+/g, ' '),
      button: (label: string) => [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label)!,
    };
  }

  it('without the duty it says who can give it, and asks nothing', async () => {
    const { http, text } = await render([held('INFORMATICA', 'DEGREE_CHANGES')]);
    expect(text()).toContain("You don't look after any curricula");
    http.expectNone((r) => r.url === URL);
  });

  it('withdraws a curriculum and offers it again', async () => {
    const { http, settle, text, button } = await render([held('INFORMATICA')]);
    http.expectOne((r) => r.url === URL && r.params.get('degreeCourse') === 'INFORMATICA').flush(desk(true));
    await settle();
    expect(text()).toContain('Reti');

    button('Stop offering Curriculum 1').click();
    await settle();
    http.expectOne({ method: 'PUT', url: `${URL}/1/withdrawal` }).flush(desk(false));
    await settle();
    expect(text()).toContain('Not offered');
    button('Offer again Curriculum 1').click();
    http.expectOne({ method: 'DELETE', url: `${URL}/1/withdrawal` }).flush(desk(true));
  });

  it('starts a draft from a copy and opens it', async () => {
    const { http, page, settle, button, text, navigate } = await render([held('INFORMATICA'), held('GESTIONALE')]);
    http.expectOne((r) => r.url === URL).flush(desk(true));
    await settle();
    expect(page.querySelector('#degree')).not.toBeNull();

    button('Start the draft').click();
    await settle();
    expect(text()).toContain('Give the curriculum a name.');

    const name = page.querySelector<HTMLInputElement>('#name')!;
    name.value = ' Cloud ';
    name.dispatchEvent(new Event('input'));
    const copy = page.querySelector<HTMLSelectElement>('#copy')!;
    copy.value = '1';
    copy.dispatchEvent(new Event('change'));
    button('Start the draft').click();
    const request = http.expectOne({ method: 'POST', url: `${URL}/drafts` });
    expect(request.request.body).toEqual({ degreeCourse: 'INFORMATICA', name: 'Cloud', copyOf: '1' });
    request.flush({ id: '10' });
    await settle();
    expect(navigate).toHaveBeenCalledWith(['/user_professor/curricula', '10']);
  });
});
