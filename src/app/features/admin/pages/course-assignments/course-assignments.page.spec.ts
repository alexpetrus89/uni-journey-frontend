import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CourseAssignmentsPage } from './course-assignments.page';

const COURSES = '/api/v1/courses';
const ROSSI = { professorCode: 'PROF0001', firstName: 'Mario', lastName: 'Rossi', active: true };

function links(path: string, assigned: boolean) {
  const href = `http://h${COURSES}/${path}/professor`;
  return { 'assign-professor': { href }, ...(assigned ? { 'unassign-professor': { href } } : {}) };
}

function course(id: string, name: string, professor: object | null, modules: object[] = []) {
  return { id, name, type: 'FISICA', cfu: 12, yearOfStudy: 1, professor, modules, _links: links(id, professor !== null) };
}

const PHYSICS = course('c-1', 'FISICA', ROSSI);
const TECHNOLOGY = course('c-2', 'TECNOLOGIA', ROSSI, [
  { id: 'm-1', name: 'MATERIALI', cfu: 6, professor: null, _links: links('c-2/modules/m-1', false) },
]);

describe('CourseAssignmentsPage', () => {
  async function render(courses: object[] = [PHYSICS, TECHNOLOGY]) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(CourseAssignmentsPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne('/api/v1/degree-course/catalog').flush([{ name: 'INGEGNERIA', graduationClass: 'BACHELOR', duration: 3 }]);
    http.expectOne(`${COURSES}/assignable-professors`).flush({ _embedded: { professors: [
      { professorCode: 'PROF0002', firstName: 'Anna', lastName: 'Bianchi', username: 'a@x.test' },
      { professorCode: 'PROF0001', firstName: 'Mario', lastName: 'Rossi', username: 'm@x.test' },
    ] } });
    await Promise.resolve();
    TestBed.tick();
    http.expectOne((r) => r.url === COURSES && r.params.get('degreeCourse') === 'INGEGNERIA').flush({ _embedded: { courses } });
    http.expectOne((r) => r.url === '/api/v1/professor-duties').flush({});
    await settle();

    const text = () => page.textContent.replace(/\s+/g, ' ');
    const button = (label: string) => [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label)!;
    const click = async (label: string) => { button(label).click(); await settle(); };
    const choose = async (code: string) => {
      const select = page.querySelector<HTMLSelectElement>('.editor select')!;
      select.value = code;
      select.dispatchEvent(new Event('change'));
      await settle();
    };
    return { http, page, settle, text, click, choose };
  }

  it('shows who teaches each course and module, and counts what is missing', async () => {
    const { text, page } = await render();

    expect(text()).toContain('Mario Rossi');
    expect(text()).toContain('Coordinator: Mario Rossi');
    expect(page.querySelector('.main-number dd')!.textContent).toBe('1');
    expect(page.querySelectorAll('.badge--warning').length).toBe(1);
  });

  it('a professor whose profile was removed still has to be replaced', async () => {
    const { text, page } = await render([course('c-1', 'FISICA', { professorCode: 'GONE0001', firstName: null, lastName: null, active: false })]);

    expect(text()).toContain('GONE0001, profile removed');
    expect(page.querySelector('.main-number dd')!.textContent).toBe('1');
  });

  it('assigns a module through its own link and shows the updated course', async () => {
    const { http, settle, text, click, choose, page } = await render();

    await click('Assign a professor to MATERIALI');
    await choose('PROF0002');
    await click('Save');
    const call = http.expectOne(`${COURSES}/c-2/modules/m-1/professor`);
    expect(call.request.method).toBe('PUT');
    expect(call.request.body).toEqual({ professorCode: 'PROF0002' });
    call.flush({ ...TECHNOLOGY, modules: [{ ...TECHNOLOGY.modules[0], professor: { ...ROSSI, professorCode: 'PROF0002', firstName: 'Anna', lastName: 'Bianchi' } }] });
    await settle();

    expect(text()).toContain('Anna Bianchi');
    expect(page.querySelector('.editor')).toBeNull();
    expect(page.querySelector('.main-number dd')!.textContent).toBe('0');
  });

  it('asks for a choice before saving, and saves nothing when it did not change', async () => {
    const { http, text, click, page } = await render();

    await click('Assign a professor to MATERIALI');
    await click('Save');
    expect(text()).toContain('Choose a professor.');

    await click('Change the professor of FISICA');
    await click('Save');
    expect(page.querySelector('.editor')).toBeNull();
    http.verify();
  });

  it('explains a conflict of interest and keeps the form open', async () => {
    const { http, settle, text, click, choose, page } = await render();

    await click('Change the professor of FISICA');
    await choose('PROF0002');
    await click('Save');
    http.expectOne(`${COURSES}/c-1/professor`).flush(
      { status: 409, title: 'Conflict of interest', detail: 'Professor PROF0002 has FISICA in their own study plan', code: 'CONFLICT_OF_INTEREST' },
      { status: 409, statusText: 'Conflict' });
    await settle();

    expect(text()).toContain('also a student with this course');
    expect(page.querySelector('.editor')).not.toBeNull();
    expect(text()).toContain('Mario Rossi');
  });

  it('leaves a course without professor, after a confirmation', async () => {
    const { http, settle, click, page } = await render();

    await click('Change the professor of FISICA');
    await click('Remove professor');
    const call = http.expectOne(`${COURSES}/c-1/professor`);
    expect(call.request.method).toBe('DELETE');
    call.flush(course('c-1', 'FISICA', null));
    await settle();

    expect(page.querySelector('.main-number dd')!.textContent).toBe('2');
  });

  it('can show only the courses that need a professor', async () => {
    const { text, click } = await render();
    await click('Without professor');

    expect(text()).toContain('TECNOLOGIA');
    expect(text()).not.toContain('FISICA');
  });
});
