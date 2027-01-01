import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ExternalDegreeService, MyExternalDegree } from '../services/external-degree.service';
import { ExternalDegreePanelComponent } from './external-degree-panel.component';

const REJECTED: MyExternalDegree = {
  declaration: {
    university: 'Universiteit Utrecht', title: 'BSc Informatica', country: 'NL', awardedOn: '2025-07-10', grade: '8', status: 'REJECTED',
    reasons: 'The title is not complete', declaredAt: '2026-12-01T10:00:00Z', decidedAt: '2026-12-02T10:00:00Z', version: 1,
  },
  _links: { edit: { href: '/api/v1/student/external-degree' } },
};

describe('ExternalDegreePanelComponent', () => {
  async function render(mine: MyExternalDegree, correct = vi.fn()) {
    TestBed.configureTestingModule({ providers: [{ provide: ExternalDegreeService, useValue: { mine: () => of(mine), correct } }] });
    const fixture = TestBed.createComponent(ExternalDegreePanelComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const click = async (label: string) => {
      [...page.querySelectorAll('button')].find((button) => button.textContent.trim() === label)!.click();
      await fixture.whenStable();
    };
    return { page, click };
  }

  it('shows nothing to who declared nothing', async () => {
    const { page } = await render({ declaration: null });

    expect(page.textContent.trim()).toBe('');
  });

  it('gives the reasons of a rejection and sends the degree again, corrected', async () => {
    const declared = { ...REJECTED, declaration: { ...REJECTED.declaration!, status: 'DECLARED' as const, reasons: null } };
    const correct = vi.fn().mockReturnValue(of(declared));
    const { page, click } = await render(REJECTED, correct);
    expect(page.textContent).toContain('The title is not complete');

    await click('Correct it');
    const title = page.querySelector<HTMLInputElement>('#degreeTitle')!;
    expect(title.value).toBe('BSc Informatica');
    title.value = 'Bachelor of Science Informatica ';
    title.dispatchEvent(new Event('input'));
    await click('Send it again');

    expect(correct).toHaveBeenCalledWith(REJECTED, {
      university: 'Universiteit Utrecht', title: 'Bachelor of Science Informatica', country: 'NL', awardedOn: '2025-07-10', grade: '8',
    });
    expect(page.textContent).toContain('To be verified');
    expect(page.querySelector('form')).toBeNull();
  });
});
