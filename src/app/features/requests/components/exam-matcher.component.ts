import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

import { DegreeTitlePipe } from '../../../shared/pipes/degree.pipe';
import { FreeExam, Matches, MatchRow, PassedExam, PlanCourse } from '../models/evaluation.model';

/** Next to each course of a study plan, the exams that count for it, chosen by the professor; below, those with CFU still to use. */
@Component({
  selector: 'app-exam-matcher',
  imports: [DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './exam-matcher.component.html',
  styleUrl: './exam-matcher.component.scss',
})
export class ExamMatcherComponent {
  /** From `matchRows`, which the page needs too. */
  readonly rows = input.required<readonly MatchRow[]>();
  /** From `freeExams`. */
  readonly free = input.required<readonly FreeExam[]>();
  readonly matches = model.required<Matches>();

  protected readonly years = computed(() => [...new Set(this.rows().map((row) => row.course.yearOfStudy))].sort((a, b) => a - b)
    .map((year) => ({ year, rows: this.rows().filter((row) => row.course.yearOfStudy === year) })));

  protected add(course: PlanCourse, select: HTMLSelectElement): void {
    const exam = select.value;
    select.value = '';
    if (exam) this.matches.update((all) => ({ ...all, [course.id]: [...(all[course.id] ?? []), exam] }));
  }

  protected remove(course: PlanCourse, exam: PassedExam): void {
    this.matches.update((all) => ({ ...all, [course.id]: (all[course.id] ?? []).filter((id) => id !== exam.id) }));
  }
}
