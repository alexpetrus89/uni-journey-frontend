import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { PrerequisitesPage } from './prerequisites.page';

const URL = '/api/v1/prerequisites';

function item(course: string, id: string, name: string, rel: string) {
  return { id, name, yearOfStudy: 1, semester: 1, _links: { [rel]: { href: `http://h${URL}/${course}/${id}` } } };
}

function course(id: string, name: string, yearOfStudy: number, prerequisites: object[], candidates: object[] = []) {
  return { id, name, cfu: 6, yearOfStudy, semester: 1, prerequisites, candidates };
}

const ANALYSIS = course('a', 'ANALISI', 1, []);
const PLANTS = course('p', 'IMPIANTI', 3, [item('p', 'a', 'ANALISI', 'remove-prerequisite')], [item('p', 'c', 'CHIMICA', 'add-prerequisite')]);

describe('PrerequisitesPage', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(PrerequisitesPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne('/api/v1/degree-course/catalog').flush([{ name: 'INGEGNERIA', graduationClass: 'BACHELOR', duration: 3 }]);
    await Promise.resolve();
    TestBed.tick();
    http.expectOne((r) => r.url === URL && r.params.get('degreeCourse') === 'INGEGNERIA').flush({ _embedded: { courses: [ANALYSIS, PLANTS] } });
    await settle();

    const text = () => page.textContent.replace(/\s+/g, ' ');
    const button = (label: string) => [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label);
    const click = async (label: string) => { button(label)!.click(); await settle(); };
    return { http, page, settle, text, button, click };
  }

  it('shows the prerequisites, and offers to add only where the backend has candidates', async () => {
    const { page, text, button } = await render();

    expect(page.querySelector('.main-number dd')!.textContent).toBe('1');
    expect(text()).toContain('no prerequisites');
    expect(button('Add a prerequisite to IMPIANTI')).toBeDefined();
    expect(button('Add a prerequisite to ANALISI')).toBeUndefined();
  });

  it('adds the chosen one through its own link and shows the whole answer', async () => {
    const { http, page, settle, text, click } = await render();
    await click('Add a prerequisite to IMPIANTI');
    await click('Save');
    expect(text()).toContain('Choose a course.');

    const select = page.querySelector<HTMLSelectElement>('.editor select')!;
    select.value = 'c';
    select.dispatchEvent(new Event('change'));
    await click('Save');
    const call = http.expectOne(`${URL}/p/c`);
    expect(call.request.method).toBe('PUT');
    call.flush({ _embedded: { courses: [ANALYSIS, course('p', 'IMPIANTI', 3,
      [item('p', 'a', 'ANALISI', 'remove-prerequisite'), item('p', 'c', 'CHIMICA', 'remove-prerequisite')])] } });
    await settle();

    expect(page.querySelector('.editor')).toBeNull();
    expect(page.querySelector('.main-number dd')!.textContent).toBe('2');
  });

  it('explains why one was refused and keeps the form open', async () => {
    const { http, page, settle, text, click } = await render();
    await click('Add a prerequisite to IMPIANTI');
    const select = page.querySelector<HTMLSelectElement>('.editor select')!;
    select.value = 'c';
    select.dispatchEvent(new Event('change'));
    await click('Save');
    http.expectOne(`${URL}/p/c`).flush(
      { status: 422, title: 'Prerequisite not allowed', detail: 'x', code: 'PREREQUISITE_NOT_ALLOWED' }, { status: 422, statusText: 'Unprocessable' });
    await settle();

    expect(text()).toContain('neither exam could ever be taken');
    expect(page.querySelector('.editor')).not.toBeNull();
  });

  it('removes one', async () => {
    const { http, page, settle, click } = await render();
    await click('Remove ANALISI from the prerequisites of IMPIANTI');
    const call = http.expectOne(`${URL}/p/a`);
    expect(call.request.method).toBe('DELETE');
    call.flush({ _embedded: { courses: [ANALYSIS, course('p', 'IMPIANTI', 3, [])] } });
    await settle();

    expect(page.querySelector('.main-number dd')!.textContent).toBe('0');
  });

  it('can show only the courses with prerequisites', async () => {
    const { page, click } = await render();
    await click('With prerequisites');

    expect([...page.querySelectorAll('.course strong')].map((c) => c.textContent)).toEqual(['IMPIANTI']);
  });
});
