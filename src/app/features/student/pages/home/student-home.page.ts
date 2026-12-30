import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { daysUntil } from '../../../../shared/days-until';
import { valueOf } from '../../../../shared/resource';
import { DateTileComponent } from '../../../../shared/ui/date-tile.component';
import { DaysLeftComponent } from '../../../../shared/ui/days-left.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { computeBookletSummary } from '../../../examinations/models/examination.model';
import { ExaminationOutcome, resolveOutcomeResult, RESULT_LABEL } from '../../../examinations/models/examination-outcome.model';
import { GradeTileComponent } from '../../../examinations/grade-tile.component';
import { ExaminationAppealService } from '../../../examinations/services/examination-appeal.service';
import { ExaminationOutcomeService } from '../../../examinations/services/examination-outcome.service';
import { ExaminationService } from '../../../examinations/services/examination.service';
import { JourneyBarsComponent } from '../../../study_plan/journey-bars.component';
import { journey, planCfu } from '../../../study_plan/models/journey.model';
import { StudyPlanService } from '../../../study_plan/services/study-plan.service';
import { currentCareer, finalGradeLabel } from '../../../careers/models/career.model';
import { CareersService } from '../../../careers/services/careers.service';
import { greetingByName } from '../../../account/greeting-by-name';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';
import { degreeTitle, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/** Where the student lands after signing in: progress, next exams and results to decide on. */
@Component({
  selector: 'app-student-home',
  imports: [AppealLabelPipe, DatePipe, DecimalPipe, RouterLink, PageHeaderComponent, LoadingComponent, DateTileComponent, DaysLeftComponent, JourneyBarsComponent, GradeTileComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './student-home.page.html',
})
export class StudentHomePage {
  private readonly exams = inject(ExaminationService);
  private readonly plans = inject(StudyPlanService);
  private readonly appeals = inject(ExaminationAppealService);
  private readonly results = inject(ExaminationOutcomeService);

  protected readonly booklet = rxResource({ stream: () => this.exams.getBooklet() });
  private readonly plan = rxResource({ stream: () => this.plans.getStudyPlan() });
  protected readonly bookings = rxResource({ stream: () => this.appeals.getBookedAppeals() });
  protected readonly outcomes = rxResource({ stream: () => this.results.getStudentOutcomes() });
  private readonly careerService = inject(CareersService);
  private readonly careers = rxResource({ stream: () => this.careerService.mine() });

  private readonly career = computed(() => currentCareer(valueOf(this.careers)?.items ?? []));

  protected readonly title = greetingByName();
  protected readonly enrollment = computed(() => {
    const career = this.career();
    return career?.degreeCourse ? $localize`${degreeTitle(career.degreeCourse.name)}:degree: · register ${career.register}:register:` : null;
  });

  /** The current career when its degree has been awarded: the student can go on with a master. */
  protected readonly graduated = computed(() => {
    const current = this.career();
    return current?.status === 'GRADUATED' ? current : null;
  });
  protected readonly finalGrade = finalGradeLabel;

  protected readonly summary = computed(() => computeBookletSummary(valueOf(this.booklet) ?? []));
  protected readonly planCfu = computed(() => {
    const plan = valueOf(this.plan);
    return plan ? planCfu(plan) : 0;
  });
  protected readonly years = computed(() => {
    const booklet = valueOf(this.booklet);
    const plan = valueOf(this.plan);
    return booklet && plan ? journey(plan, booklet) : [];
  });
  /** The backend keeps past bookings in the list: only the exams from today on are "next". */
  protected readonly nextBookings = computed(() =>
    [...(valueOf(this.bookings) ?? [])]
      .filter((appeal) => daysUntil(appeal.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4),
  );
  protected readonly nextOutcomes = computed(() => (valueOf(this.outcomes) ?? []).slice(0, 4));
  protected readonly resultLabel = RESULT_LABEL;

  protected resultOf(outcome: ExaminationOutcome) {
    return resolveOutcomeResult(outcome);
  }
}
