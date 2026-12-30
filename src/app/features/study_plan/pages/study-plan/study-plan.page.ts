import { DatePipe } from '@angular/common';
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
import { ExaminationService } from '../../../examinations/services/examination.service';
import { JourneyBarsComponent } from '../../journey-bars.component';
import { journey } from '../../models/journey.model';
import { PlanSlot, StudyPlan, StudyPlanCourse } from '../../models/study-plan.model';
import { StudyPlanService } from '../../services/study-plan.service';
import { ElectiveDialogComponent, ElectiveDialogData } from './elective-dialog.component';
import { SwapCourseDialogComponent, SwapCourseDialogData } from './swap-course-dialog.component';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/**
 * The student's plan, year by year, with the grades already in the booklet. A plan
 * with a curriculum changes through its elective slots (link `choose`); in one without, elective courses carry a
 * `replace` link and can be swapped.
 */
@Component({
  selector: 'app-study-plan',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, CourseTypePipe, DatePipe, JourneyBarsComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './study-plan.page.html',
  styleUrl: './study-plan.page.scss',
})
export class StudyPlanPage {
  private readonly service = inject(StudyPlanService);
  private readonly exams = inject(ExaminationService);
  private readonly dialog = inject(Dialog);
  private readonly toast = inject(ToastService);

  protected readonly plan = rxResource({ stream: () => this.service.getStudyPlan() });

  /** Only adds the grades: without it the plan is still shown. */
  protected readonly booklet = rxResource({ stream: () => this.exams.getBooklet() });
  protected readonly valueOf = valueOf;

  /** The degree course of the mandatory courses; only the courses taken from another one name theirs. */
  protected readonly ownDegree = computed(() => valueOf(this.plan)?.courses.find((c) => c.mandatoryCourse)?.degreeCourse);
  protected readonly summary = computed(() => {
    const plan = valueOf(this.plan);
    if (!plan) return null;
    const regulation = $localize`Regulation ${plan.ordering}:ordering:`;
    const curriculum = plan.curriculum ? $localize`Curriculum ${plan.curriculum}:curriculum:` : null;
    return [this.ownDegree(), curriculum, regulation].filter(Boolean).join(' · ');
  });
  protected readonly years = computed(() => journey(valueOf(this.plan) ?? { courses: [] }, valueOf(this.booklet) ?? []));
  protected readonly totals = computed(() => {
    const steps = this.years().flatMap((year) => year.steps);
    return {
      earnedCfu: this.years().reduce((sum, year) => sum + year.earnedCfu, 0),
      cfu: this.years().reduce((sum, year) => sum + year.totalCfu, 0),
      passed: steps.filter((step) => step.exam).length,
      courses: steps.length,
      open: this.years().reduce((sum, year) => sum + year.openSlots.length, 0),
      replaceable: steps.filter((step) => this.canReplace(step.course)).length,
    };
  });

  protected canReplace(course: StudyPlanCourse): boolean {
    return hasLink(course, Rels.REPLACE);
  }

  protected canChoose(slot: PlanSlot | null): slot is PlanSlot {
    return hasLink(slot, Rels.CHOOSE);
  }

  protected choose(slot: PlanSlot): void {
    const ref = this.dialog.open<StudyPlan, ElectiveDialogData>(ElectiveDialogComponent, {
      data: { slot, ownDegree: this.ownDegree() },
      backdropClass: 'ui-backdrop',
    });
    ref.closed.subscribe((updated) => {
      if (!updated) return;
      this.plan.set(updated);
      this.toast.success($localize`Elective course saved in your study plan.`);
    });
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
