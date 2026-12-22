import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { greeting } from '../../../../shared/greeting';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { computeBookletSummary } from '../../../examinations/models/examination.model';
import { ExaminationOutcome, resolveOutcomeResult, RESULT_LABEL } from '../../../examinations/models/examination-outcome.model';
import { ExaminationAppealService } from '../../../examinations/services/examination-appeal.service';
import { ExaminationOutcomeService } from '../../../examinations/services/examination-outcome.service';
import { ExaminationService } from '../../../examinations/services/examination.service';
import { StudyPlanService } from '../../../study_plan/services/study-plan.service';
import { currentCareer, finalGradeLabel } from '../../../careers/models/career.model';
import { CareersService } from '../../../careers/services/careers.service';
import { MyAccountService } from '../../../account/services/my-account.service';
import { daysUntil, journey } from '../../models/journey.model';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';

/** Where the student lands after signing in: progress, next exams and results to decide on. */
@Component({
  selector: 'app-student-home',
  imports: [AppealLabelPipe, DatePipe, DecimalPipe, RouterLink, PageHeaderComponent, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './student-home.page.html',
  styleUrl: './student-home.page.scss',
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

  private readonly accounts = inject(MyAccountService);
  private readonly account = rxResource({ stream: () => this.accounts.get() });
  private readonly career = computed(() => currentCareer(valueOf(this.careers)?.items ?? []));

  private readonly hello = greeting();
  /** The name arrives after the page: until then (or without it) the greeting stands alone. */
  protected readonly title = computed(() => {
    const name = valueOf(this.account)?.firstName;
    return name ? `${this.hello}, ${name}` : this.hello;
  });
  protected readonly enrollment = computed(() => {
    const career = this.career();
    return career?.degreeCourse ? $localize`${career.degreeCourse.name}:degree: · register ${career.register}:register:` : null;
  });

  /** The current career when its degree has been awarded: the student can go on with a master. */
  protected readonly graduated = computed(() => {
    const current = this.career();
    return current?.status === 'GRADUATED' ? current : null;
  });
  protected readonly finalGrade = finalGradeLabel;

  protected readonly summary = computed(() => computeBookletSummary(valueOf(this.booklet) ?? []));
  protected readonly planCfu = computed(() => (valueOf(this.plan)?.courses ?? []).reduce((sum, c) => sum + c.cfu, 0));
  protected readonly years = computed(() => {
    const booklet = valueOf(this.booklet);
    return booklet ? journey(valueOf(this.plan)?.courses ?? [], booklet) : [];
  });
  /** The backend keeps past bookings in the list: only the exams from today on are "next". */
  protected readonly nextBookings = computed(() =>
    [...(valueOf(this.bookings) ?? [])]
      .map((appeal) => ({ appeal, days: daysUntil(appeal.date) }))
      .filter((booking) => booking.days >= 0)
      .sort((a, b) => a.days - b.days)
      .slice(0, 4),
  );
  protected readonly nextOutcomes = computed(() => (valueOf(this.outcomes) ?? []).slice(0, 4));
  protected readonly resultLabel = RESULT_LABEL;

  protected resultOf(outcome: ExaminationOutcome) {
    return resolveOutcomeResult(outcome);
  }
}
