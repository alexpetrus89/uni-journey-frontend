import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { CurriculumService } from '../../../catalog/services/curriculum.service';
import { DegreeChange } from '../../models/degree-change.model';
import { DegreeChangesService } from '../../services/degree-changes.service';
import { DegreeChangeFormPage } from './degree-change-form.page';

const DRAFT: DegreeChange = {
  id: 'r1', status: 'DRAFT', register: '100003', from: 'INGEGNERIA INFORMATICA', destinationId: 'd1', destination: 'INGEGNERIA GESTIONALE',
  curriculum: 'Industriale', motivation: 'I like it more', notes: null, createdAt: '2026-12-30T10:00:00Z', submittedAt: null, closedAt: null, evaluation: null, attachments: [],
  _links: { edit: { href: '/r1' }, submit: { href: '/r1/submission' }, attach: { href: '/r1/attachments' }, delete: { href: '/r1' } },
};
const pdf = (name: string, size = 10) => new File([new Uint8Array(size)], name);

describe('DegreeChangeFormPage', () => {
  const service = {
    mine: vi.fn(), destinations: vi.fn(), draft: vi.fn(), edit: vi.fn(), submit: vi.fn(), attach: vi.fn(), detach: vi.fn(),
  };

  beforeEach(() => {
    Object.values(service).forEach((method) => method.mockReset());
    service.mine.mockReturnValue(of({ items: [], _links: { 'request-change': { href: '/r' } } }));
    service.destinations.mockReturnValue(of([{ id: 'd1', name: 'INGEGNERIA GESTIONALE' }]));
    service.draft.mockReturnValue(of(DRAFT));
    service.edit.mockReturnValue(of(DRAFT));
    service.submit.mockReturnValue(of({ ...DRAFT, status: 'SUBMITTED' }));
  });

  async function render(id?: string) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DegreeChangesService, useValue: service },
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } },
        { provide: CurriculumService, useValue: { getCurricula: () => of([{ name: 'Industriale', description: null, cfu: 180, courses: [], slots: [] }]) } },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(DegreeChangeFormPage);
    if (id) fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string, event = 'input') => {
      const field = page.querySelector<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(event));
    };
    const press = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => button.textContent.includes(label))!.click();
      await fixture.whenStable();
    };
    const choose = async (...files: File[]) => {
      const field = page.querySelector<HTMLInputElement>('#files')!;
      Object.defineProperty(field, 'files', { value: files, configurable: true });
      field.dispatchEvent(new Event('change'));
      await fixture.whenStable();
    };
    return { fixture, page, navigate, type, press, choose };
  }

  it('saves the form, then submits it', async () => {
    const { fixture, page, navigate, type, press } = await render();
    type('#destinationId', 'd1', 'change');
    await fixture.whenStable();
    page.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
    type('#motivation', '  I like it more ');
    await press('Submit the request');

    expect(service.draft).toHaveBeenCalledWith(expect.anything(), { destinationId: 'd1', curriculum: 'Industriale', motivation: 'I like it more', notes: null });
    expect(service.submit).toHaveBeenCalledWith(DRAFT);
    expect(navigate).toHaveBeenCalledWith('/user_student/requests');
  });

  it('asks for the destination always, for the reasons only to submit', async () => {
    const { fixture, page, type, press } = await render();
    await press('Save the draft');
    expect(service.draft).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Required.');

    type('#destinationId', 'd1', 'change');
    await fixture.whenStable();
    page.querySelector<HTMLInputElement>('input[type="radio"]')!.click();
    await press('Submit the request');
    expect(service.draft).not.toHaveBeenCalled();
    expect(page.textContent).toContain('Write the reasons before you submit.');

    await press('Save the draft');
    expect(service.draft).toHaveBeenCalledOnce();
  });

  it('opens a draft with everything in it, curriculum included, and attaches files one after the other', async () => {
    service.mine.mockReturnValue(of({ items: [DRAFT], _links: {} }));
    const file = (id: string) => ({ id, fileName: `${id}.pdf`, mediaType: 'application/pdf', size: 10, uploadedAt: '', _links: { self: { href: `/${id}` }, delete: { href: `/${id}` } } });
    service.attach.mockReturnValueOnce(of({ ...DRAFT, attachments: [file('a')] })).mockReturnValueOnce(of({ ...DRAFT, attachments: [file('a'), file('b')] }));
    const { page, choose } = await render('r1');
    expect(page.querySelector<HTMLSelectElement>('#destinationId')!.value).toBe('d1');
    expect(page.querySelector<HTMLInputElement>('input[type="radio"]')!.checked).toBe(true);
    expect(page.querySelector<HTMLTextAreaElement>('#motivation')!.value).toBe('I like it more');

    await choose(pdf('a.pdf'), pdf('b.PDF'));

    expect(service.edit).toHaveBeenCalledOnce();
    expect(service.attach).toHaveBeenCalledTimes(2);
    expect(page.querySelectorAll('app-attachment-list li').length).toBe(2);
  });

  it('refuses the wrong files before sending them, and explains a refusal of the server', async () => {
    service.mine.mockReturnValue(of({ items: [DRAFT], _links: {} }));
    const { page, choose } = await render('r1');
    await choose(pdf('page.html'));
    expect(page.textContent).toContain('page.html is not a PDF, JPG or PNG file.');
    await choose(pdf('big.pdf', 5 * 1024 * 1024 + 1));
    expect(page.textContent).toContain('big.pdf is larger than 5 MB.');
    await choose(...Array.from({ length: 6 }, (_, i) => pdf(`${i}.pdf`)));
    expect(page.textContent).toContain('A request can have at most five files.');
    expect(service.attach).not.toHaveBeenCalled();

    service.attach.mockReturnValue(throwError(() => ({ status: 400, code: 'ATTACHMENT_REJECTED', message: 'Only PDF...' })));
    await choose(pdf('fake.pdf'));
    expect(page.textContent).toContain("This file can't be attached");
  });

  it('asks to choose again when the destination no longer accepts requests, and for one before the files', async () => {
    service.mine.mockReturnValue(of({ items: [{ ...DRAFT, destinationId: 'gone' }], _links: {} }));
    const { page, choose } = await render('r1');
    expect(page.textContent).toContain('no longer accepts requests');
    expect(page.querySelector<HTMLSelectElement>('#destinationId')!.value).toBe('');
    await choose(pdf('a.pdf'));
    expect(page.textContent).toContain('First choose where you want to go');
    expect(service.edit).not.toHaveBeenCalled();
  });

  it('does not open a form that could not be saved', async () => {
    service.mine.mockReturnValue(of({ items: [{ ...DRAFT, _links: {} }], _links: {} }));
    expect((await render('r1')).page.textContent).toContain('This request can no longer be changed');
    TestBed.resetTestingModule();
    expect((await render()).page.textContent).toContain("This request can't be written now");
  });
});
