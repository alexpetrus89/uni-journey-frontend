import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CreditRecognitionsService } from '../../services/credit-recognitions.service';
import { DegreeChangesService } from '../../services/degree-changes.service';
import { MyRequestsPage } from './my-requests.page';

const request = (status: string, links: string[]) => ({
  id: status, status, register: '100003', from: 'INGEGNERIA INFORMATICA', destinationId: 'd1', destination: 'INGEGNERIA GESTIONALE', curriculum: 'Industriale',
  motivation: 'I like it more', notes: 'See the file', createdAt: '2026-12-30T10:00:00Z', submittedAt: status === 'DRAFT' ? null : '2026-12-30T11:00:00Z',
  closedAt: status === 'WITHDRAWN' ? '2026-12-31T11:00:00Z' : null, evaluation: null as unknown,
  attachments: [{ id: 'f1', fileName: 'transcript.pdf', mediaType: 'application/pdf', size: 2_621_440, uploadedAt: '', _links: { self: { href: '/f1' }, delete: { href: '/f1' } } }],
  _links: Object.fromEntries(links.map((rel) => [rel, { href: `/${rel}` }])),
});

describe('MyRequestsPage', () => {
  const service = { mine: vi.fn(), confirm: vi.fn(), withdraw: vi.fn(), delete: vi.fn(), download: vi.fn() };
  const confirm = vi.fn();

  async function render(items: unknown[], links: Record<string, unknown> = {}, credits: unknown[] = []) {
    service.mine.mockReturnValue(of({ items, _links: links }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), { provide: DegreeChangesService, useValue: service }, { provide: ConfirmService, useValue: { confirm } },
        { provide: CreditRecognitionsService, useValue: { mine: () => of(credits) } },
      ],
    });
    const fixture = TestBed.createComponent(MyRequestsPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const press = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => button.textContent.includes(label))!.click();
      await fixture.whenStable();
    };
    return { page, press, actions: () => [...page.querySelectorAll('.form-actions .btn')].map((button) => button.textContent.trim()) };
  }

  beforeEach(() => {
    [service.mine, service.confirm, service.withdraw, service.delete, service.download, confirm].forEach((mock) => mock.mockReset());
    confirm.mockResolvedValue(true);
  });

  it('shows every request with its files, and the way to a new one', async () => {
    const { page, actions } = await render([request('WITHDRAWN', [])], { 'request-change': { href: '/r' } });
    expect(page.textContent).toContain('Change to Ingegneria gestionale');
    expect(page.textContent).toContain('Withdrawn');
    expect(page.textContent).toContain('I like it more');
    expect(page.textContent).toContain('transcript.pdf');
    expect(page.textContent).toContain('2.5 MB');
    expect(page.textContent).not.toContain('Remove');
    expect(actions()).toEqual([]);
    expect(page.querySelector('a.btn--primary')!.getAttribute('href')).toBe('/user_student/requests/degree-change');
  });

  it('offers what the links allow, and asks before withdrawing', async () => {
    service.withdraw.mockReturnValue(of({}));
    const { page, press, actions } = await render([request('SUBMITTED', ['withdraw-request'])]);
    expect(actions()).toEqual(['Withdraw the request']);
    expect(page.querySelector('ui-page-header a')).toBeNull();

    confirm.mockResolvedValueOnce(false);
    await press('Withdraw the request');
    expect(service.withdraw).not.toHaveBeenCalled();
    await press('Withdraw the request');
    expect(service.withdraw).toHaveBeenCalledOnce();
    expect(service.mine).toHaveBeenCalledTimes(2);
  });

  it('shows the answer of the professor with the recognised exams', async () => {
    const accepted = { ...request('ACCEPTED', ['confirm', 'withdraw-request']), evaluation: { at: '2026-12-31T10:00:00Z', note: 'Welcome', entryYear: 2, confirmBy: '2027-01-29T10:00:00Z',
      recognized: [{ course: 'macchine', cfu: 12, grade: 30, honors: true, exams: ['fisica', 'elettrotecnica'] }] } };
    service.confirm.mockReturnValue(throwError(() => ({ status: 409, code: 'STATE_CONFLICT', message: 'There is a grade to accept or refuse.' })));
    const { page, press, actions } = await render([accepted]);
    expect(page.textContent).toContain('Welcome');
    expect(page.textContent).toContain('You start from year 2.');
    expect(page.textContent).toContain('from fisica, elettrotecnica');
    expect(page.textContent).toMatch(/30\s+with honours/);
    expect(page.textContent).toContain('To be confirmed by January 29, 2027.');
    expect(actions()).toEqual(['Confirm the change', 'Withdraw the request']);

    confirm.mockResolvedValueOnce(false);
    await press('Confirm the change');
    expect(service.confirm).not.toHaveBeenCalled();
    await press('Confirm the change');
    expect(service.confirm).toHaveBeenCalledWith(accepted);
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('There is a grade to accept or refuse.');
  });

  it('tells what becomes of the credits already earned', async () => {
    const file = { id: 'f', status: 'OPEN', register: '100020', degreeCourse: 'INGEGNERIA ELETTRONICA MAGISTRALE', openedAt: '2026-12-31T10:00:00Z', hasEvaluator: true, evaluation: null };
    const { page } = await render([], {}, [
      file, { ...file, id: 'g', hasEvaluator: false },
      { ...file, id: 'h', status: 'RECOGNIZED', evaluation: { at: '2026-12-31T11:00:00Z', note: null, recognized: [{ course: 'segnali', cfu: 9, grade: 25, honors: false, exams: ['segnali'] }] } },
    ]);
    const [waiting, nobody, recognized] = page.querySelectorAll('article');
    expect(waiting.textContent).toContain('Ingegneria elettronica magistrale');
    expect(waiting.textContent).toContain('A professor is evaluating which ones count');
    expect(nobody.textContent).toContain('have yet to choose the professor');
    expect(recognized.textContent).toContain('from segnali');
    expect(recognized.textContent).toContain('in the booklet of your new career');
    expect(page.textContent).not.toContain('You start from year');
    expect(page.textContent).not.toContain('No requests yet');
  });

  it('goes on with a draft or deletes it, and says when it could not', async () => {
    service.delete.mockReturnValue(throwError(() => ({ status: 409, code: 'STATE_CONFLICT', message: 'Not possible now.' })));
    const { page, press, actions } = await render([request('DRAFT', ['edit', 'delete', 'submit', 'attach'])]);
    expect(actions()).toEqual(['Continue the draft', 'Delete the draft']);
    await press('Delete the draft');
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Not possible now.');
  });
});
