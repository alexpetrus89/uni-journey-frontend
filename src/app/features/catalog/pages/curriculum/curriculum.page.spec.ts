import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CurriculumService } from '../../services/curriculum.service';
import { CurriculumPage } from './curriculum.page';

const course = (name: string, yearOfStudy: number, cfu: number, mandatoryCourse = true) => ({ name, type: 'FISICA', cfu, yearOfStudy, mandatoryCourse });

describe('CurriculumPage', () => {
  async function render(courses: Observable<unknown>, curricula: unknown[] = []) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: CurriculumService, useValue: { getCoursesByDegreeCourse: () => courses, getCurricula: () => of(curricula) } }],
    });
    const fixture = TestBed.createComponent(CurriculumPage);
    fixture.componentRef.setInput('degreeCourseName', 'INGEGNERIA CIVILE');
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the courses by year with their CFU', async () => {
    const page = await render(of({ content: [course('hydraulics', 2, 9, false), course('physics', 1, 6), course('statics', 1, 12)], totalElements: 3 }));

    expect(page.querySelector('.main-number dd')!.textContent).toBe('27');
    expect([...page.querySelectorAll('summary h2')].map((h) => h.textContent)).toEqual(['Year 1', 'Year 2']);
    expect([...page.querySelectorAll('summary .cfu')].map((c) => c.textContent)).toEqual(['18 CFU', '9 CFU']);
    expect([...page.querySelectorAll('.badge')].map((b) => b.closest('li')!.querySelector('strong')!.textContent)).toEqual(['hydraulics']);
  });

  it('counts the CFU of one curriculum, not of all their courses together', async () => {
    const curriculum = (name: string) => ({ name, description: null, cfu: 180, courses: [], slots: [] });
    const page = await render(of({ content: [course('physics', 1, 6)], totalElements: 1 }), [curriculum('Systems'), curriculum('Automation')]);

    expect(page.querySelector('.main-number dd')!.textContent).toBe('180');
    expect([...page.querySelectorAll('.option .name')].map((n) => n.textContent)).toEqual(['Systems', 'Automation']);
    expect(page.querySelector('summary .cfu')).toBeNull();
  });

  it('says so when the degree course is unknown or cannot be loaded', async () => {
    const page = await render(throwError(() => ({ status: 404 })));

    expect(page.textContent).toContain("The curriculum couldn't be loaded");
  });
});
