import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { Observable, of, throwError } from 'rxjs';

import { Curriculum } from '../models/curriculum.model';
import { CurriculumService } from '../services/curriculum.service';
import { CurriculumChoiceComponent } from './curriculum-choice.component';

const course = (name: string, yearOfStudy: number) => ({ name, yearOfStudy, cfu: 6, semester: 1 });
const curriculum = (name: string, second: string, options: string[] = []): Curriculum => ({
  name, description: `About ${name}`, cfu: 18, courses: [course('physics', 1), course(second, 2)], slots: [{ yearOfStudy: 2, semester: 2, cfu: 6, options }],
});
const TWO = [curriculum('Systems', 'databases'), curriculum('Automation', 'robotics', ['drives', 'sensors'])];

describe('CurriculumChoiceComponent', () => {
  async function render(answer: (degreeCourse: string) => Observable<Curriculum[]>, degreeCourse = 'INFORMATICA') {
    TestBed.configureTestingModule({ providers: [{ provide: CurriculumService, useValue: { getCurricula: answer } }] });
    const fixture = TestBed.createComponent(CurriculumChoiceComponent);
    const control = new FormControl('', { nonNullable: true });
    fixture.componentRef.setInput('degreeCourse', degreeCourse);
    fixture.componentRef.setInput('control', control);
    await fixture.whenStable();
    return { fixture, control, page: fixture.nativeElement as HTMLElement };
  }

  it('asks for a choice and shows the study plan of the chosen curriculum', async () => {
    const { fixture, control, page } = await render(() => of(TWO));
    expect(control.valid).toBe(false);
    expect(page.querySelector('.preview')).toBeNull();

    page.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click();
    await fixture.whenStable();

    expect(control.value).toBe('Automation');
    expect(control.valid).toBe(true);
    const years = [...page.querySelectorAll('details')];
    expect(years.map((y) => y.open)).toEqual([false, true]);
    expect(years[0].textContent).toContain('Same in every curriculum');
    expect(years[1].textContent).toContain('robotics');
    expect(years[1].textContent).toContain('one of: drives, sensors');
  });

  it('shows nothing and asks for nothing where there are no curricula, or no degree course yet', async () => {
    const { control, page } = await render(() => of([]));
    expect(page.textContent.trim()).toBe('');
    expect(control.valid).toBe(true);

    TestBed.resetTestingModule();
    const empty = await render(() => { throw new Error('not to be asked'); }, '');
    expect(empty.control.valid).toBe(true);
  });

  it('forgets the choice when the degree course changes', async () => {
    const { fixture, control } = await render((degree) => of(degree === 'INFORMATICA' ? TWO : [curriculum('Industry', 'logistics')]));
    control.setValue('Systems');
    fixture.componentRef.setInput('degreeCourse', 'GESTIONALE');
    await fixture.whenStable();

    expect(control.value).toBe('');
    expect(control.valid).toBe(false);
  });

  it('keeps the choice a draft comes with', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: CurriculumService, useValue: { getCurricula: () => of(TWO) } }] });
    const fixture = TestBed.createComponent(CurriculumChoiceComponent);
    const control = new FormControl('Automation', { nonNullable: true });
    fixture.componentRef.setInput('degreeCourse', 'INFORMATICA');
    fixture.componentRef.setInput('control', control);
    await fixture.whenStable();

    expect(control.value).toBe('Automation');
  });

  it('does not let the form go when the curricula cannot be loaded', async () => {
    const { control, page } = await render(() => throwError(() => ({ status: 500 })));

    expect(page.textContent).toContain("The curricula couldn't be loaded.");
    expect(control.valid).toBe(false);
  });
});
