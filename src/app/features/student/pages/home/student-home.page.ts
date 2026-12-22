import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../../../../core/session/session.store';
import { greeting } from '../../../../shared/greeting';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { computeBookletSummary } from '../../../examinations/models/examination.model';
import { ExaminationAppealService } from '../../../examinations/services/examination-appeal.service';
import { ExaminationOutcomeService } from '../../../examinations/services/examination-outcome.service';
import { ExaminationService } from '../../../examinations/services/examination.service';
import { StudyPlanService } from '../../../study_plan/services/study-plan.service';
import { currentCareer, finalGradeLabel } from '../../../careers/models/career.model';
import { CareersService } from '../../../careers/services/careers.service';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';

/** Where the student lands after signing in: progress, next exams and results to decide on. */
@Component({
  selector: 'app-student-home',
  imports: [AppealLabelPipe, RouterLink, PageHeaderComponent, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './student-home.page.html',
  styleUrl: './student-home.page.scss',
})
export class StudentHomePage {
  protected readonly session = inject(SessionStore);
  protected readonly greeting = greeting();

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

  /** The current career when its degree has been awarded: the student can go on with a master. */
  protected readonly graduated = computed(() => {
    const current = currentCareer(valueOf(this.careers)?.items ?? []);
    return current?.status === 'GRADUATED' ? current : null;
  });
  protected readonly finalGrade = finalGradeLabel;

  protected readonly summary = computed(() => computeBookletSummary(valueOf(this.booklet) ?? []));
  protected readonly planCfu = computed(() => (valueOf(this.plan)?.courses ?? []).reduce((sum, c) => sum + c.cfu, 0));
  protected readonly progress = computed(() => {
    const total = this.planCfu();
    return total ? Math.min(100, Math.round((this.summary().totalCfu / total) * 100)) : 0;
  });
  protected readonly nextBookings = computed(() =>
    [...(valueOf(this.bookings) ?? [])].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4),
  );
  protected readonly nextOutcomes = computed(() => (valueOf(this.outcomes) ?? []).slice(0, 4));
}
