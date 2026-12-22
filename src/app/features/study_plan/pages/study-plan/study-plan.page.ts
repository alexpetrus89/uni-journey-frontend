import { Dialog } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CourseTypePipe } from '../../../../shared/pipes/course-type.pipe';
import { StudyPlan, StudyPlanCourse } from '../../models/study-plan.model';
import { StudyPlanService } from '../../services/study-plan.service';
import { SwapCourseDialogComponent, SwapCourseDialogData } from './swap-course-dialog.component';

/** The student's plan, year by year. Elective courses carry a `replace` link and can be swapped. */
@Component({
  selector: 'app-study-plan',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, CourseTypePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './study-plan.page.html',
  styleUrl: './study-plan.page.scss',
})
export class StudyPlanPage {
  private readonly service = inject(StudyPlanService);
  private readonly dialog = inject(Dialog);
  private readonly toast = inject(ToastService);

  protected readonly plan = rxResource({ stream: () => this.service.getStudyPlan() });

  protected readonly totalCfu = computed(() => (valueOf(this.plan)?.courses ?? []).reduce((sum, c) => sum + c.cfu, 0));
  protected readonly summary = computed(() => {
    const plan = valueOf(this.plan);
    return plan ? $localize`Regulation ${plan.ordering}:ordering: · ${this.totalCfu()}:cfu: CFU in total` : null;
  });
  protected readonly years = computed(() => {
    const byYear = new Map<number, StudyPlanCourse[]>();
    for (const course of valueOf(this.plan)?.courses ?? []) {
      byYear.set(course.yearOfStudy, [...(byYear.get(course.yearOfStudy) ?? []), course]);
    }
    return [...byYear.entries()].sort(([a], [b]) => a - b).map(([year, courses]) => ({
      year,
      courses,
      cfu: courses.reduce((sum, c) => sum + c.cfu, 0),
    }));
  });

  protected canReplace(course: StudyPlanCourse): boolean {
    return hasLink(course, Rels.REPLACE);
  }

  protected replace(course: StudyPlanCourse): void {
    const ref = this.dialog.open<StudyPlan, SwapCourseDialogData>(SwapCourseDialogComponent, {
      data: { course },
      backdropClass: 'ui-backdrop',
    });
    ref.closed.subscribe((updated) => {
      if (!updated) return;
      this.plan.set(updated);
      this.toast.success($localize`"${course.name}" replaced. Bookings for its exams were cancelled.`);
    });
  }
}
