import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { valueOf } from '../../../../shared/resource';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { PlanSlot, StudyPlan, StudyPlanCourse } from '../../models/study-plan.model';
import { StudyPlanService } from '../../services/study-plan.service';

export interface ElectiveDialogData {
  readonly slot: PlanSlot;
  readonly ownDegree: string | undefined;
}

/**
 * Pick the course of an elective slot. The backend lists only the courses that can fill it: the group of
 * the slot, or for a free choice the electives of a degree course, the student's own to begin with.
 */
@Component({
  selector: 'app-elective-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'dialog', 'aria-labelledby': 'elective-title' },
  templateUrl: './elective-dialog.component.html',
  styleUrl: './swap-course-dialog.component.scss',
})
export class ElectiveDialogComponent {
  private readonly service = inject(StudyPlanService);
  private readonly catalogService = inject(CatalogService);
  protected readonly ref = inject<DialogRef<StudyPlan>>(DialogRef);
  private readonly data = inject<ElectiveDialogData>(DIALOG_DATA);
  protected readonly slot = this.data.slot;
  protected readonly free = this.slot.options.length === 0;

  private readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  /** Without the catalog, the student's own degree course can still be browsed. */
  protected readonly degreeCourses = computed(() =>
    valueOf(this.catalog)?.map((dc) => dc.name) ?? (this.data.ownDegree ? [this.data.ownDegree] : []));
  protected readonly degreeCourse = signal(this.data.ownDegree ?? '');

  protected readonly candidates = rxResource({
    params: () => this.degreeCourse(),
    stream: ({ params }) => this.service.getElectives(this.slot, this.free ? params : undefined),
  });
  protected readonly items = computed(() => valueOf(this.candidates) ?? []);

  /** Reset when the degree course changes. */
  protected readonly selected = linkedSignal<StudyPlanCourse[] | undefined, StudyPlanCourse | null>({
    source: () => valueOf(this.candidates),
    computation: () => null,
  });
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected confirm(): void {
    const course = this.selected();
    if (!course) return;
    this.saving.set(true);
    this.error.set(null);
    this.service.chooseElective(course).subscribe({
      next: (plan) => this.ref.close(plan),
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(localErrorMessage(err, $localize`The course could not be saved. Try again.`));
      },
    });
  }
}
