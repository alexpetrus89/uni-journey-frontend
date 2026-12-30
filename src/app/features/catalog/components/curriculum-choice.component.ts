import { ChangeDetectionStrategy, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

import { valueOf } from '../../../shared/resource';
import { curriculumYears } from '../models/curriculum.model';
import { CurriculumService } from '../services/curriculum.service';

/**
 * The curricula of a degree course, with the study plan of the chosen one year by year. Shows nothing
 * for a degree course without curricula, whose students get all its courses. The control holds the name
 * and is required only while there is something to choose: the backend would pick the first by itself,
 * but the choice belongs to the student.
 */
@Component({
  selector: 'app-curriculum-choice',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './curriculum-choice.component.html',
  styleUrl: './curriculum-choice.component.scss',
})
export class CurriculumChoiceComponent {
  private readonly service = inject(CurriculumService);

  /** Name of the degree course; empty until one is chosen. */
  readonly degreeCourse = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  /** The form was submitted without a choice. */
  readonly missing = input(false);

  protected readonly curricula = rxResource({
    params: () => this.degreeCourse() || undefined,
    stream: ({ params }) => this.service.getCurricula(params),
  });
  protected readonly items = computed(() => valueOf(this.curricula) ?? []);

  private readonly chosen = toSignal(toObservable(this.control).pipe(switchMap((control) => control.valueChanges.pipe(startWith(control.value)))));
  protected readonly selected = computed(() => this.items().find((curriculum) => curriculum.name === this.chosen()));
  protected readonly years = computed(() => {
    const curriculum = this.selected();
    return curriculum ? curriculumYears(curriculum, this.items()) : [];
  });

  constructor() {
    // the curriculum of one degree course means nothing in another
    let previous = '';
    effect(() => {
      const degreeCourse = this.degreeCourse();
      const control = this.control();
      // the first one may come with its curriculum: a draft opened again
      const changed = previous !== '' && previous !== degreeCourse;
      previous = degreeCourse;
      if (changed) untracked(() => { if (control.value) control.reset(''); });
    });
    effect(() => {
      // while they load, or if they cannot be loaded, the form does not leave without the choice
      const required = !!this.degreeCourse() && (this.curricula.isLoading() || !!this.curricula.error() || this.items().length > 0);
      const control = this.control();
      control.setValidators(required ? [Validators.required] : []);
      control.updateValueAndValidity({ emitEvent: false });
    });
  }
}
