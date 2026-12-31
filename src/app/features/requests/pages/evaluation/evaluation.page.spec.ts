import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EvaluationSheet, suggestedYear } from '../../models/evaluation.model';
import { EvaluationsService } from '../../services/evaluations.service';
import { EvaluationPage } from './evaluation.page';

const exam = (id: string, name: string, subject: string, cfu: number) => ({ id, name, subject, cfu, grade: 28, honors: false, date: '2026-06-01' });
const course = (id: string, name: string, subject: string, cfu: number, yearOfStudy: number, proposed: string[] = []) => ({ id, name, subject, cfu, yearOfStudy, proposed });
const SHEET: EvaluationSheet = {
  request: {
    id: 'r1', status: 'SUBMITTED', firstName: 'Luca', lastName: 'Moretti', register: '100003', from: 'INGEGNERIA INFORMATICA', destinationId: 'd1',
    destination: 'INGEGNERIA GESTIONALE', curriculum: 'Industriale', motivation: 'I like it more', notes: null, createdAt: '2026-12-30T10:00:00Z',
    submittedAt: '2026-12-30T11:00:00Z', closedAt: null, evaluation: null, attachments: [], _links: {},
  },
  exams: [exam('e1', 'analisi', 'MATEMATICA', 12), exam('e2', 'elettrotecnica', 'ING_ELETTRICA', 6), exam('e3', 'fisica', 'FISICA', 6)],
  plan: [course('c1', 'analisi', 'MATEMATICA', 12, 1, ['e1']), course('c2', 'macchine', 'FISICA', 12, 2)],
  lastYear: 3,
  entryThresholds: { 2: 18, 3: 42 },
  _links: { approve: { href: '/r1/acceptance' }, reject: { href: '/r1/rejection' } },
};

describe('EvaluationPage', () => {
  const service = { sheet: vi.fn(), accept: vi.fn(), reject: vi.fn() };
  const confirm = vi.fn();

  beforeEach(() => {
    [service.sheet, service.accept, service.reject, confirm].forEach((mock) => mock.mockReset());
    confirm.mockResolvedValue(true);
    service.accept.mockReturnValue(of({
      ...SHEET, exams: [], plan: [], _links: {},
      request: { ...SHEET.request, status: 'ACCEPTED', evaluation: { at: '2026-12-31T10:00:00Z', note: null, entryYear: 2, confirmBy: '2027-01-29T10:00:00Z', recognized: [{ course: 'analisi', cfu: 12, grade: 28, honors: false, exams: ['analisi'] }] } },
    }));
  });

  async function render(sheet: EvaluationSheet = SHEET) {
    service.sheet.mockReturnValue(of(sheet));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: EvaluationsService, useValue: service }, { provide: ConfirmService, useValue: { confirm } }],
    });
    const fixture = TestBed.createComponent(EvaluationPage);
    fixture.componentRef.setInput('id', 'r1');
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => (button.getAttribute('aria-label') ?? button.textContent).includes(label))!.click();
      await fixture.whenStable();
    };
    const pick = async (name: string, value: string) => {
      const select = page.querySelector<HTMLSelectElement>(`select[aria-label="Add an exam for ${name}"]`)!;
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };
    const year = () => page.querySelector<HTMLSelectElement>('#entry-year')!.value;
    return { fixture, page, press, pick, year };
  }

  it('starts from the proposed exams, suggests the year, and sends the matches', async () => {
    const { page, press, pick, year } = await render();
    expect(page.textContent).toContain('12 CFU recognised.');
    expect(year()).toBe('1');
    const groups = [...page.querySelectorAll('select[aria-label="Add an exam for macchine"] optgroup')];
    expect(groups.map((group) => [group.getAttribute('label'), group.textContent.trim()])).toEqual([
      ['Same subject', 'fisica (6 CFU)'], ['Other exams', 'elettrotecnica (6 CFU)']]);

    await pick('macchine', 'e3');
    expect(page.textContent).toContain('6 of 12 CFU');
    await press('Accept the request');
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Exams for too few CFU: macchine.');
    expect(confirm).not.toHaveBeenCalled();

    await pick('macchine', 'e2');
    expect(page.textContent).toContain('24 CFU recognised.');
    expect(year()).toBe('2');
    await press('Accept the request');
    expect(service.accept).toHaveBeenCalledWith(SHEET, 2, null, { c1: ['e1'], c2: ['e3', 'e2'] });
    expect(page.textContent).toContain('The student starts from year 2.');
    expect(page.textContent).not.toContain('Your answer');
  });

  it('lets an exam count for several courses while it has CFU for them, and shows what is left', async () => {
    const plan = [course('c1', 'analisi 1', 'MATEMATICA', 6, 1, ['e1']), course('c2', 'analisi 2', 'MATEMATICA', 6, 1), course('c3', 'statistica', 'MATEMATICA', 6, 2)];
    const { page, press, pick } = await render({ ...SHEET, plan });
    const free = () => [...page.querySelectorAll('.free li')].map((item) => item.textContent.trim());
    expect(page.textContent).toContain('6 of its 12 CFU');
    expect(free()).toEqual(['analisi (6 of 12 CFU left)', 'elettrotecnica (6 CFU)', 'fisica (6 CFU)']);

    await pick('analisi 2', 'e1');
    expect(free()).toEqual(['elettrotecnica (6 CFU)', 'fisica (6 CFU)']);
    expect(page.querySelector('select[aria-label="Add an exam for statistica"]')!.textContent).not.toContain('analisi');
    expect(page.querySelector('select[aria-label="Add an exam for analisi 1"]'), 'a shared exam is the only one').toBeNull();
    await press('Accept the request');
    expect(service.accept).toHaveBeenCalledWith(expect.anything(), 1, null, { c1: ['e1'], c2: ['e1'] });
  });

  it('takes a proposed exam away, which another course can then use', async () => {
    const { page, press } = await render();
    await press('Remove analisi from analisi');
    expect(page.textContent).toContain('0 CFU recognised.');
    expect(page.querySelector('select[aria-label="Add an exam for macchine"]')!.textContent).toContain('analisi');
  });

  it('asks for the reasons of a refusal, and says when it could not be sent', async () => {
    service.reject.mockReturnValue(throwError(() => ({ status: 409, code: 'STATE_CONFLICT', message: 'Not possible now.' })));
    const { page, press } = await render({ ...SHEET, _links: { reject: { href: '/r1/rejection' } } });
    expect(page.textContent).toContain('This request can only be rejected');
    expect(page.textContent).not.toContain('Exams to recognise');
    await press('Reject the request');
    expect(page.textContent).toContain('Write the reasons before you reject.');
    expect(service.reject).not.toHaveBeenCalled();

    const note = page.querySelector<HTMLTextAreaElement>('#note')!;
    note.value = ' The places are over ';
    note.dispatchEvent(new Event('input'));
    await press('Reject the request');
    expect(service.reject).toHaveBeenCalledWith(expect.anything(), 'The places are over');
    expect(page.textContent).toContain('Not possible now.');
  });

  it('never suggests a year the degree course does not have', () => {
    expect(suggestedYear({ ...SHEET, lastYear: 2 }, 60)).toBe(2);
    expect(suggestedYear({ ...SHEET, entryThresholds: {} }, 60)).toBe(1);
  });
});
