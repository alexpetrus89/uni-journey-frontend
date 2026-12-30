import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import { StudyPlanPage } from './study-plan.page';

const OWN = 'INGEGNERIA GESTIONALE';
const course = (name: string, yearOfStudy: number, extra: object = {}) => ({ name, degreeCourse: OWN, cfu: 6, yearOfStudy, mandatoryCourse: false, type: 'FISICA', ...extra });
const choose = { choose: { href: 'http://localhost/api/v1/study-plan/slots/s2/courses{?degreeCourse}', templated: true } };
const slot = (id: string, chosen: string | null, extra: object = {}) => ({ id, yearOfStudy: 2, semester: 1, cfu: 6, options: [], course: chosen, ...extra });
const PLAN = {
  ordering: 'ORD270', curriculum: 'Operations',
  courses: [course('physics', 1, { mandatoryCourse: true }), course('lean production', 2)],
  slots: [slot('s1', 'lean production'), slot('s2', null, { _links: choose })],
};

describe('StudyPlanPage', () => {
  async function render(plan: object) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: CatalogService, useValue: { getCatalog: () => of([{ name: OWN }, { name: 'FISICA' }]) } }],
    });
    const fixture = TestBed.createComponent(StudyPlanPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/study-plan').flush(plan);
    http.expectOne((r) => r.url.includes('/examination')).flush({});
    await fixture.whenStable();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  const settle = async () => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  };

  it('shows the curriculum, the chosen elective and the place still empty', async () => {
    const { page } = await render(PLAN);

    expect(page.textContent).toContain('Curriculum Operations');
    expect(page.textContent).toContain('Your elective choice');
    expect(page.textContent).toContain('Elective course to choose');
    // no link: the exam of the first slot is already in the booklet
    expect([...page.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual(['Choose']);
  });

  it('fills a slot with a course of any degree course', async () => {
    const { http, page } = await render(PLAN);
    page.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
    http.expectOne(`/api/v1/study-plan/slots/s2/courses?degreeCourse=${OWN.replace(' ', '+')}`).flush({});
    await settle();
    const dialog = document.querySelector('app-elective-dialog')!;
    expect(dialog.textContent).toContain('No course of this degree can fill this place.');

    const degree = dialog.querySelector('select')!;
    degree.value = 'FISICA';
    degree.dispatchEvent(new Event('change'));
    await settle();
    http.expectOne('/api/v1/study-plan/slots/s2/courses?degreeCourse=FISICA').flush({
      _embedded: { courses: [course('astronomy', 1, { degreeCourse: 'FISICA', _links: { choose: { href: 'http://localhost/api/v1/study-plan/slots/s2' } } })] },
    });
    await settle();
    dialog.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
    await settle();
    dialog.querySelector<HTMLButtonElement>('.btn--primary')!.click();

    const request = http.expectOne('/api/v1/study-plan/slots/s2');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ course: 'astronomy', degreeCourse: 'FISICA' });
    request.flush({ ...PLAN, courses: [...PLAN.courses, course('astronomy', 2)], slots: [PLAN.slots[0], slot('s2', 'astronomy', { _links: choose })] });
    await settle();

    expect(document.querySelector('app-elective-dialog')).toBeNull();
    expect(page.textContent).not.toContain('Elective course to choose');
    expect(page.querySelector('button')!.getAttribute('aria-label')).toBe('Change astronomy');
  });

  it('offers no elective slots in a plan without a curriculum', async () => {
    const { page } = await render({ ordering: 'ORD270', curriculum: null, courses: [course('physics', 1, { _links: { replace: { href: '/x' } } })], slots: [] });

    expect(page.textContent).toContain('Courses you can replace');
    expect([...page.querySelectorAll('button')].map((b) => b.textContent!.trim())).toEqual(['Replace']);
  });
});
