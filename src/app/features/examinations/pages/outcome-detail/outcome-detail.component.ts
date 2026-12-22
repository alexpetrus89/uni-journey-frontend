import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { longDateFormatter } from '../../../../shared/long-date';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { averageWith, computeBookletSummary } from '../../models/examination.model';
import { ExaminationOutcome, resolveOutcomeResult, RESULT_LABEL } from '../../models/examination-outcome.model';
import { ExaminationOutcomeService } from '../../services/examination-outcome.service';
import { ExaminationService } from '../../services/examination.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { AppealLabelPipe } from '../../pipes/appeal-label.pipe';
import { appealLabel } from '../../models/examination-appeal.model';
import { degreeTitle } from '../../../../shared/pipes/degree.pipe';

/** One result. The available decisions are the outcome's links (`accept`, `resolve`). */
@Component({
  selector: 'app-outcome-detail',
  imports: [AppealLabelPipe, DecimalPipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './outcome-detail.component.html',
  styleUrl: './outcome-detail.component.scss',
})
export class OutcomeDetailComponent {
  private readonly outcomes = inject(ExaminationOutcomeService);
  private readonly exams = inject(ExaminationService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  private readonly longDate = longDateFormatter();

  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly outcome = rxResource({
    params: () => Number(this.id()),
    stream: ({ params }) => this.outcomes.getOutcomeById(params),
  });
  protected readonly serverFailed = computed(() => serverFailed(this.outcome));
  protected readonly current = computed(() => valueOf(this.outcome));
  protected readonly result = computed(() => {
    const outcome = valueOf(this.outcome);
    return outcome ? resolveOutcomeResult(outcome) : null;
  });
  private readonly booklet = rxResource({ stream: () => this.exams.getBooklet() });
  /** What the decision changes; not for a module, whose grade enters the average with its course. */
  protected readonly averages = computed(() => {
    const outcome = this.current();
    const booklet = valueOf(this.booklet);
    if (!outcome || !booklet?.length || outcome.appeal.module || !this.canAccept()) return null;
    return { now: computeBookletSummary(booklet).weightedAverage, accepting: averageWith(booklet, outcome.grade, outcome.appeal.courseCfu) };
  });
  protected readonly canAccept = computed(() => hasLink(valueOf(this.outcome), Rels.ACCEPT));
  protected readonly canResolve = computed(() => hasLink(valueOf(this.outcome), Rels.RESOLVE));
  protected readonly label = RESULT_LABEL;
  protected readonly busy = signal(false);

  protected examOf({ appeal }: ExaminationOutcome): string {
    return $localize`${degreeTitle(appeal.degreeCourse)}:degree: · exam of ${this.longDate(appeal.date)}:date:`;
  }

  protected accept(): void {
    const outcome = valueOf(this.outcome);
    if (!outcome || this.busy()) return;
    this.busy.set(true);
    this.exams.acceptGrade(outcome).subscribe({
      next: (result) => {
        if (result.recorded) {
          const entry = result.entry;
          this.toast.success($localize`${entry?.courseName ?? outcome.appeal.course}:value:: ${entry?.grade ?? outcome.grade} recorded in your booklet.`);
        } else {
          const missing = (result.partial?.missingModules ?? []).map((m) => m.name).join(', ');
          this.toast.success($localize`${appealLabel(outcome.appeal)}:module:: ${outcome.grade} accepted. Pass ${missing}:missing: by ${result.partial?.validUntil ?? ''}:deadline: to record the course.`);
        }
        void this.router.navigateByUrl('/user_student/examinations/booklet');
      },
      error: (err: ApiError) => this.fail(err, $localize`The grade could not be recorded. Try again.`),
    });
  }

  protected async refuse(): Promise<void> {
    const outcome = valueOf(this.outcome);
    if (!outcome) return;
    const ok = await this.confirm.confirm({
      title: $localize`Refuse this grade?`,
      message: $localize`The ${outcome.grade} in ${appealLabel(outcome.appeal)} will not be recorded, and you'll need to take the exam again. This can't be undone.`,
      confirmLabel: $localize`Refuse grade`,
      cancelLabel: $localize`Go back`,
      danger: true,
    });
    if (ok) this.resolve($localize`Refused by the student`, $localize`Grade refused.`);
  }

  protected acknowledge(): void {
    this.resolve($localize`Acknowledged by the student`, $localize`Result acknowledged.`);
  }

  private resolve(message: string, done: string): void {
    const outcome = valueOf(this.outcome);
    if (!outcome || this.busy()) return;
    this.busy.set(true);
    this.outcomes.resolveOutcome(outcome, message).subscribe({
      next: () => {
        this.toast.success(done);
        void this.router.navigateByUrl('/user_student/examinations/outcomes');
      },
      error: (err: ApiError) => this.fail(err, $localize`Something went wrong. Try again.`),
    });
  }

  private fail(err: ApiError, fallback: string): void {
    this.busy.set(false);
    this.toast.error(localErrorMessage(err, fallback));
  }
}
