import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { EvaluationAnswerComponent } from '../../components/evaluation-answer.component';
import { ExamMatcherComponent } from '../../components/exam-matcher.component';
import { CREDIT_STATUS_TEXT, CreditSheet } from '../../models/credit-recognition.model';
import { freeExams, Matches, matchProblem, matchRows, proposedMatches, recognizedCfu } from '../../models/evaluation.model';
import { CreditRecognitionsService } from '../../services/credit-recognitions.service';

/**
 * /user_professor/credit-recognitions/:id: next to each course of the new study plan, the exams of the other masters that count for it.
 * What is recognised enters the booklet at once: the student has nothing to confirm.
 */
@Component({
  selector: 'app-credit-recognition',
  imports: [DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, EvaluationAnswerComponent, ExamMatcherComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './credit-recognition.page.html',
  styleUrl: './credit-recognition.page.scss',
})
export class CreditRecognitionPage {
  private readonly service = inject(CreditRecognitionsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  /** Route parameter (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly resource = rxResource({ params: () => this.id(), stream: ({ params }) => this.service.sheet(params) });
  protected readonly sheet = computed(() => valueOf(this.resource));
  protected readonly canRecognize = computed(() => hasLink(this.sheet(), Rels.APPROVE));
  protected readonly canReject = computed(() => hasLink(this.sheet(), Rels.REJECT));
  protected readonly status = CREDIT_STATUS_TEXT;

  protected readonly matches = linkedSignal<CreditSheet | undefined, Matches>({
    source: this.sheet,
    computation: (sheet) => (sheet ? proposedMatches(sheet) : {}),
  });
  protected readonly rows = computed(() => { const sheet = this.sheet(); return sheet ? matchRows(sheet, this.matches()) : []; });
  protected readonly free = computed(() => { const sheet = this.sheet(); return sheet ? freeExams(sheet, this.matches()) : []; });
  protected readonly recognizedCfu = computed(() => recognizedCfu(this.rows()));

  protected readonly note = signal('');
  protected readonly noteMissing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async recognize(sheet: CreditSheet): Promise<void> {
    this.noteMissing.set(false);
    const problem = this.recognizedCfu() ? matchProblem(this.rows()) : $localize`Choose at least one exam, or recognise nothing.`;
    this.error.set(problem);
    if (problem) return;
    const sure = await this.confirm.confirm({
      title: $localize`Recognise these credits?`,
      message: $localize`${this.recognizedCfu()}:cfu: CFU enter the student's booklet now, and the bookings for those exams are cancelled. The student is notified, and you can no longer change the answer.`,
      confirmLabel: $localize`Recognise the credits`,
    });
    if (sure) this.run(this.service.recognize(sheet, this.note().trim() || null, this.matches()), $localize`The credits have been recognised.`);
  }

  protected async reject(sheet: CreditSheet): Promise<void> {
    const reasons = this.note().trim();
    this.noteMissing.set(!reasons);
    this.error.set(null);
    if (!reasons) return;
    const sure = await this.confirm.confirm({
      title: $localize`Recognise nothing?`,
      message: $localize`The student will take every exam of the study plan. They read your reasons, and you can no longer change the answer.`,
      confirmLabel: $localize`Recognise nothing`,
      danger: true,
    });
    if (sure) this.run(this.service.reject(sheet, reasons), $localize`The student has been told that no exam counts.`);
  }

  private run(action: Observable<CreditSheet>, done: string): void {
    this.error.set(null);
    this.busy.set(true);
    action.subscribe({
      next: (sheet) => {
        this.busy.set(false);
        this.toast.success(done);
        this.resource.set(sheet);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The operation could not be completed.`));
      },
    });
  }
}
