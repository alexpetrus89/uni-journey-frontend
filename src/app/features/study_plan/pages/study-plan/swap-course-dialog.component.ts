import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { of } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { StudyPlan, StudyPlanCourse } from '../../models/study-plan.model';
import { StudyPlanService } from '../../services/study-plan.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

export interface SwapCourseDialogData {
  readonly course: StudyPlanCourse;
}

/**
 * Pick the course that takes the place of an elective. Candidates come from the course's
 * `replace` link; only those with a `swap` link (same CFU) can be chosen.
 */
@Component({
  selector: 'app-swap-course-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'dialog', 'aria-labelledby': 'swap-title' },
  templateUrl: './swap-course-dialog.component.html',
  styleUrl: './swap-course-dialog.component.scss',
})
export class SwapCourseDialogComponent {
  private readonly service = inject(StudyPlanService);
  protected readonly ref = inject<DialogRef<StudyPlan>>(DialogRef);
  protected readonly course = inject<SwapCourseDialogData>(DIALOG_DATA).course;

  protected readonly degreeCourses = toSignal(inject(CatalogService).getCatalog(), { initialValue: [] });
  protected readonly degreeCourse = signal(this.course.degreeCourse);

  protected readonly candidates = rxResource({
    params: () => this.degreeCourse(),
    stream: ({ params }) => (params ? this.service.getCandidates(this.course, params) : of([])),
  });
  protected readonly swappable = computed(() => (this.candidates.value() ?? []).filter((c) => hasLink(c, Rels.SWAP)));
  protected readonly others = computed(() => (this.candidates.value() ?? []).length - this.swappable().length);

  /** Reset when the degree course changes. */
  protected readonly selected = linkedSignal<StudyPlanCourse[] | undefined, StudyPlanCourse | null>({
    source: () => this.candidates.value(),
    computation: () => null,
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected confirm(): void {
    const candidate = this.selected();
    if (!candidate) return;
    this.saving.set(true);
    this.error.set(null);
    this.service
      .swapCourse(candidate, {
        courseToAdd: candidate.name,
        degreeCourseOfCourseToAdd: this.degreeCourse(),
        courseToRemove: this.course.name,
        degreeCourseOfCourseToRemove: this.course.degreeCourse,
      })
      .subscribe({
        next: (plan) => this.ref.close(plan),
        error: (err: ApiError) => {
          this.saving.set(false);
          this.error.set(localErrorMessage(err, $localize`The courses could not be swapped. Try again.`));
        },
      });
  }
}
