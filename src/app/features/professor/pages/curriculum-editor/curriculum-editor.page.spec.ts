import { Dialog } from '@angular/cdk/dialog';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CurriculumEditorPage, SAVE_DELAY_MS } from './curriculum-editor.page';

const URL = '/api/v1/teaching/curricula/c-1/draft';
const COURSES = [
  { id: 'a', name: 'analisi', cfu: 12, yearOfStudy: 1, semester: 1, activity: 'TAUGHT' },
  { id: 't', name: 'tirocinio', cfu: 6, yearOfStudy: 2, semester: 2, activity: 'INTERNSHIP' },
];
const DESK = { degreeCourse: 'INFORMATICA', graduationClass: 'MASTER', duration: 2, courses: COURSES, curricula: [], drafts: [] };

function draft(version: number, courses: string[], ready = false) {
  const href = `http://h${URL}`;
  return {
    id: 'c-1', degreeCourse: 'INFORMATICA', name: 'Reti', description: null, revision: false, version, updatedAt: '2026-12-30T10:00:00Z',
    courses: courses.map((id) => ({ id, yearOfStudy: null })), slots: [],
    checks: [
      { rule: 'INTERNSHIP', blocking: true, satisfied: ready, year: null, value: ready ? 1 : 0, min: 1, max: 1, courses: [] },
      { rule: 'EXAMS', blocking: false, satisfied: false, year: null, value: 13, min: null, max: 12, courses: [] },
    ],
    _links: { save: { href }, delete: { href }, ...(ready ? { publish: { href: `${href}/publication` } } : {}) },
  };
}

describe('CurriculumEditorPage', () => {
  afterEach(() => vi.useRealTimers());

  async function render(first = draft(1, ['a']), slot?: object) {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } },
        { provide: Dialog, useValue: { open: () => ({ closed: of(slot) }) } }],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(CurriculumEditorPage);
    fixture.componentRef.setInput('id', 'c-1');
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await vi.advanceTimersByTimeAsync(1); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne(URL).flush(first);
    await settle();
    http.expectOne((r) => r.url === '/api/v1/teaching/curricula').flush(DESK);
    await settle();

    const text = () => page.textContent.replace(/\s+/g, ' ');
    const button = (label: string) => [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label)!;
    const box = (name: string) => [...page.querySelectorAll('label')].find((l) => l.textContent.includes(name))!.querySelector('input')!;
    const wait = async () => { await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS); fixture.detectChanges(); };
    return { fixture, http, page, settle, text, button, box, wait, navigate };
  }

  it('saves a change on its own and shows the rules of the answer', async () => {
    const { http, text, button, box, wait, settle } = await render();
    expect(text()).toContain('1 rule still to respect');
    expect(text()).toContain('Only a warning');
    expect(button('Publish').disabled).toBe(true);

    box('tirocinio').click();
    await wait();
    const save = http.expectOne({ method: 'PUT', url: URL });
    expect(save.request.body).toEqual({ version: 1, name: 'Reti', description: '', courses: ['a', 't'], slots: [] });
    save.flush(draft(2, ['a', 't'], true));
    await settle();

    expect(text()).toContain('Everything is in order.');
    expect(text()).toContain('Draft saved');
    expect(button('Publish').disabled).toBe(false);
  });

  it('sends one request at a time: a change made meanwhile goes on top of the saved version', async () => {
    const { http, box, wait, settle } = await render();
    box('tirocinio').click();
    await wait();
    const first = http.expectOne({ method: 'PUT', url: URL });
    box('analisi').click();
    await wait();
    http.expectNone({ method: 'PUT', url: URL });

    first.flush(draft(2, ['a', 't'], true));
    await settle();
    const second = http.expectOne({ method: 'PUT', url: URL });
    expect(second.request.body).toMatchObject({ version: 2, courses: ['t'] });
  });

  it('adds the choice made in the dialog', async () => {
    const slot = { yearOfStudy: 2, semester: 1, cfu: 6, options: [] };
    const { http, text, button, wait } = await render(undefined, slot);
    button('Add a choice to year 2').click();
    await wait();

    expect(text()).toContain('Free choice');
    expect(http.expectOne({ method: 'PUT', url: URL }).request.body).toMatchObject({ slots: [slot] });
  });

  it('when a colleague saved first, it asks to read the draft again', async () => {
    const { http, text, button, box, wait, settle } = await render();
    box('tirocinio').click();
    await wait();
    http.expectOne({ method: 'PUT', url: URL }).flush({ status: 409, code: 'CONCURRENT_MODIFICATION', title: 'x' }, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(text()).toContain('Somebody else changed this draft');
    expect(box('tirocinio').checked).toBe(true);

    button('Read it again').click();
    await settle();
    http.expectOne({ method: 'GET', url: URL }).flush(draft(5, []));
    await settle();
    expect(box('tirocinio').checked).toBe(false);
    expect(text()).not.toContain('Somebody else');
  });

  it('saves at once what is waiting when the page closes', async () => {
    const { fixture, http, box } = await render();
    box('tirocinio').click();
    fixture.destroy();
    http.expectOne({ method: 'PUT', url: URL });
  });

  it('does not save an empty name', async () => {
    const { http, page, text, wait } = await render();
    const name = page.querySelector<HTMLInputElement>('#name')!;
    name.value = '  ';
    name.dispatchEvent(new Event('change'));
    await wait();
    expect(text()).toContain('A curriculum needs a name.');
    http.expectNone({ method: 'PUT', url: URL });
  });

  it('publishes the version on screen and goes back to the list', async () => {
    const { http, button, settle, navigate } = await render(draft(7, ['a', 't'], true));
    button('Publish').click();
    await settle();
    const request = http.expectOne({ method: 'POST', url: `${URL}/publication` });
    expect(request.request.body).toEqual({ version: 7 });
    request.flush(DESK);
    await settle();
    expect(navigate).toHaveBeenCalledWith(['/user_professor/curricula'], { queryParams: { degree: 'INFORMATICA' } });
  });
});
