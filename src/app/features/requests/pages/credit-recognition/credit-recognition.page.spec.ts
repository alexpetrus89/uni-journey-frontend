import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CreditSheet } from '../../models/credit-recognition.model';
import { CreditRecognitionPage } from './credit-recognition.page';

const BASE = '/api/v1/teaching/credit-recognitions/f1';
const exam = (id: string, name: string, cfu: number) => ({
  id, name, subject: 'ING_INFORMATICA', cfu, grade: 25, honors: false, date: '2024-03-20', degreeCourse: 'INGEGNERIA DELLE TELECOMUNICAZIONI MAGISTRALE',
});
const SHEET: CreditSheet = {
  file: {
    id: 'f1', status: 'OPEN', firstName: 'Marta', lastName: 'Leone', register: '100020', degreeCourse: 'INGEGNERIA ELETTRONICA MAGISTRALE',
    openedAt: '2026-12-31T10:00:00Z', hasEvaluator: true, evaluation: null,
  },
  exams: [exam('e1', 'segnali', 9), exam('e2', 'satelliti', 6)],
  plan: [
    { id: 'c1', name: 'segnali', subject: 'ING_ELETTRONICA', cfu: 9, yearOfStudy: 1, elective: false, proposed: ['e1'] },
    { id: 'c2', name: 'radar', subject: 'ING_ELETTRONICA', cfu: 6, yearOfStudy: 2, elective: true, proposed: [] },
  ],
  _links: { approve: { href: `http://h${BASE}/recognition` }, reject: { href: `http://h${BASE}/rejection` } },
};

describe('CreditRecognitionPage', () => {
  const confirm = vi.fn();
  beforeEach(() => confirm.mockReset().mockResolvedValue(true));

  async function render(sheet: CreditSheet = SHEET) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: ConfirmService, useValue: { confirm } }],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(CreditRecognitionPage);
    fixture.componentRef.setInput('id', 'f1');
    fixture.detectChanges();
    http.expectOne(BASE).flush(sheet);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => (button.getAttribute('aria-label') ?? button.textContent).includes(label))!.click();
      await fixture.whenStable();
    };
    return { fixture, page, press, http };
  }

  it('starts from the exam in common, says where it was passed, and sends the matches', async () => {
    const { fixture, page, press, http } = await render();
    expect(page.textContent).toContain('9 CFU recognised.');
    expect(page.textContent).toContain('Ingegneria delle telecomunicazioni magistrale');
    expect(page.textContent).toContain('elective, takes an empty place in the plan');

    await press('Recognise the credits');
    const sent = http.expectOne({ method: 'POST', url: `${BASE}/recognition` });
    expect(sent.request.body).toEqual({ note: null, recognitions: [{ courseId: 'c1', examIds: ['e1'] }] });
    sent.flush({ ...SHEET, exams: [], plan: [], _links: {}, file: { ...SHEET.file, status: 'RECOGNIZED',
      evaluation: { at: '2026-12-31T11:00:00Z', note: null, recognized: [{ course: 'segnali', cfu: 9, grade: 25, honors: false, exams: ['segnali'] }] } } });
    await fixture.whenStable();
    expect(page.textContent).toContain('from segnali');
    expect(page.textContent).not.toContain('starts from year');
    expect(page.textContent).not.toContain('Your answer');
  });

  it('wants an exam to recognise something and reasons to recognise nothing', async () => {
    const { page, press, http } = await render();
    await press('Remove segnali from segnali');
    await press('Recognise the credits');
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Choose at least one exam, or recognise nothing.');
    await press('Recognise nothing');
    expect(page.textContent).toContain('Write the reasons first.');
    expect(confirm).not.toHaveBeenCalled();

    const note = page.querySelector<HTMLTextAreaElement>('#note')!;
    note.value = ' The programme has changed ';
    note.dispatchEvent(new Event('input'));
    await press('Recognise nothing');
    expect(http.expectOne({ method: 'POST', url: `${BASE}/rejection` }).request.body).toEqual({ reasons: 'The programme has changed' });
  });

  it('can only be closed once the career is over', async () => {
    const { page } = await render({ ...SHEET, exams: [], plan: [], _links: { reject: { href: `http://h${BASE}/rejection` } } });
    expect(page.textContent).toContain('Nothing can be recognised any more');
    expect(page.textContent).not.toContain('Exams to recognise');
  });
});
