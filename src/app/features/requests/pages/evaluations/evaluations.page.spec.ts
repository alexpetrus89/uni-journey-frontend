import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { EvaluationsService } from '../../services/evaluations.service';
import { EvaluationsPage } from './evaluations.page';

const request = (id: string, status: string, lastName: string) => ({
  id, status, firstName: 'Luca', lastName, from: 'INGEGNERIA INFORMATICA', destination: 'INGEGNERIA GESTIONALE', submittedAt: '2026-12-30T11:00:00Z',
});

describe('EvaluationsPage', () => {
  async function render(requests: unknown[]) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: EvaluationsService, useValue: { list: () => of(requests) } }] });
    const fixture = TestBed.createComponent(EvaluationsPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('keeps the requests to evaluate apart from those already answered', async () => {
    const page = await render([request('a', 'SUBMITTED', 'Moretti'), request('b', 'REJECTED', 'Rossi')]);
    const [waiting, answered] = page.querySelectorAll('section');
    expect(waiting.textContent).toContain('Moretti Luca');
    expect(waiting.querySelector('a')!.getAttribute('href')).toBe('/user_professor/degree-changes/a');
    expect(answered.textContent).toContain('Rossi Luca');
    expect(answered.textContent).toContain('Rejected');
  });

  it('says when nothing waits', async () => {
    const page = await render([]);
    expect(page.querySelectorAll('section')).toHaveLength(1);
    expect(page.textContent).toContain('No request is waiting for you.');
  });
});
