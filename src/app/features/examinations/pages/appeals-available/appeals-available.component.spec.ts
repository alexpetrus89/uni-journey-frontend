import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ExternalDegreeService } from '../../../careers/services/external-degree.service';
import { ExaminationAppeal } from '../../models/examination-appeal.model';
import { ExaminationAppealService } from '../../services/examination-appeal.service';
import { AppealsAvailableComponent } from './appeals-available.component';

function appeal(id: number, course: string, extra: Partial<ExaminationAppeal>): ExaminationAppeal {
  return {
    id, course, courseId: String(id), degreeCourse: 'INGEGNERIA', courseCfu: 6, professorCode: 'AB12CD34', professorFullName: 'Ada Rossi',
    description: '', date: '2027-01-20', students: [], ...extra,
  };
}

describe('AppealsAvailableComponent', () => {
  async function page(appeals: ExaminationAppeal[], declaration: { status: string } | null = null): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ExternalDegreeService, useValue: { mine: () => of({ declaration }) } },
        { provide: ExaminationAppealService, useValue: { getAvailableAppeals: () => of(appeals) } }],
    });
    const fixture = TestBed.createComponent(AppealsAvailableComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const bookable = appeal(1, 'geometria', { _links: { book: { href: '/api/v1/examination-appeal/1/booking' } } });
  const later = appeal(2, 'fisica', { opensOn: '2027-06-12' });

  it('keeps the exams not open yet apart, with the day they open and no button', async () => {
    const element = await page([later, bookable]);

    const open = element.querySelector('section[aria-label="Open exam sessions"]');
    expect(open?.textContent).toContain('geometria');
    expect(open?.textContent).not.toContain('fisica');
    const locked = element.querySelector('section[aria-labelledby="not-open-title"]');
    expect(locked?.textContent).toContain('fisica');
    expect(locked?.textContent).toContain('June 12, 2027');
    expect(locked?.querySelector('button')).toBeNull();
  });

  it('tells who entered with a degree still to verify why nothing can be booked', async () => {
    const unverified = await page([appeal(1, 'geometria', {})], { status: 'DECLARED' });
    expect(unverified.textContent).toContain('once the administration has verified');
    expect(unverified.textContent).not.toContain('Bookings closed');

    TestBed.resetTestingModule();
    expect((await page([bookable], { status: 'VERIFIED' })).textContent).not.toContain('once the administration has verified');
  });

  it('names the prerequisites still to pass', async () => {
    const element = await page([bookable, appeal(3, 'impianti', { missingPrerequisites: ['chimica', 'fisica'] })]);

    const locked = element.querySelector('section[aria-labelledby="not-open-title"]');
    expect(locked?.textContent).toContain('impianti');
    expect(locked?.textContent).toContain('To pass first: chimica, fisica');
    expect(locked?.querySelector('button')).toBeNull();
    expect(locked?.textContent).not.toContain('Exams from');
  });

  it('says there is nothing to book when every session is for later', async () => {
    const element = await page([later]);

    expect(element.textContent).toContain('Nothing to book for now');
    expect(element.querySelector('button')).toBeNull();
  });
});
