import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CreditRecognitionsService } from '../../services/credit-recognitions.service';
import { CreditRecognitionsPage } from './credit-recognitions.page';

const file = (id: string, status: string, lastName: string) => ({
  id, status, firstName: 'Marta', lastName, degreeCourse: 'INGEGNERIA ELETTRONICA MAGISTRALE', openedAt: '2026-12-31T11:00:00Z',
});

describe('CreditRecognitionsPage', () => {
  async function render(files: unknown[]) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: CreditRecognitionsService, useValue: { list: () => of(files) } }] });
    const fixture = TestBed.createComponent(CreditRecognitionsPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('keeps the files to evaluate apart from those already answered', async () => {
    const page = await render([file('a', 'OPEN', 'Leone'), file('b', 'REJECTED', 'Rossi')]);
    const [waiting, answered] = page.querySelectorAll('section');
    expect(waiting.textContent).toContain('Leone Marta');
    expect(waiting.querySelector('a')!.getAttribute('href')).toBe('/user_professor/credit-recognitions/a');
    expect(answered.textContent).toContain('Not recognised');
  });

  it('says when nobody waits', async () => {
    const page = await render([]);
    expect(page.querySelectorAll('section')).toHaveLength(1);
    expect(page.textContent).toContain('Nobody is waiting for you.');
  });
});
