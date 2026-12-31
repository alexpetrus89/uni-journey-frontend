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
import { AttachmentListComponent } from '../../components/attachment-list.component';
import { EvaluationAnswerComponent } from '../../components/evaluation-answer.component';
import { ExamMatcherComponent } from '../../components/exam-matcher.component';
import { STATUS_TEXT } from '../../models/degree-change.model';
import { EvaluationSheet, freeExams, Matches, matchProblem, matchRows, proposedMatches, recognizedCfu, suggestedYear } from '../../models/evaluation.model';
import { EvaluationsService } from '../../services/evaluations.service';

/**
 * /user_professor/degree-changes/:id: the request, and next to each course of the study plan asked for the exams that count for it.
 * The exams with the same name are already chosen; the backend checks every match again and computes the grades.
 */
@Component({
  selector: 'app-evaluation',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, AttachmentListComponent, EvaluationAnswerComponent, ExamMatcherComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './evaluation.page.html',
  styleUrl: './evaluation.page.scss',
})
export class EvaluationPage {
  private readonly service = inject(EvaluationsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  /** Route parameter (withComponentInputBinding). */
  readonly id = input.required<string>();

  protected readonly resource = rxResource({ params: () => this.id(), stream: ({ params }) => this.service.sheet(params) });
  protected readonly sheet = computed(() => valueOf(this.resource));
  protected readonly canAccept = computed(() => hasLink(this.sheet(), Rels.APPROVE));
  protected readonly canReject = computed(() => hasLink(this.sheet(), Rels.REJECT));
  protected readonly status = STATUS_TEXT;

  protected readonly matches = linkedSignal<EvaluationSheet | undefined, Matches>({
    source: this.sheet,
    computation: (sheet) => (sheet ? proposedMatches(sheet) : {}),
  });
  protected readonly rows = computed(() => { const sheet = this.sheet(); return sheet ? matchRows(sheet, this.matches()) : []; });
  protected readonly free = computed(() => { const sheet = this.sheet(); return sheet ? freeExams(sheet, this.matches()) : []; });
  protected readonly recognizedCfu = computed(() => recognizedCfu(this.rows()));
  protected readonly suggested = computed(() => { const sheet = this.sheet(); return sheet ? suggestedYear(sheet, this.recognizedCfu()) : 1; });
  /** Follows the suggestion until the professor chooses another. */
  protected readonly entryYear = linkedSignal(() => this.suggested());
  protected readonly entryYears = computed(() => Array.from({ length: this.sheet()?.lastYear ?? 1 }, (_, i) => i + 1));

  protected readonly note = signal('');
  protected readonly noteMissing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async accept(sheet: EvaluationSheet): Promise<void> {
    this.noteMissing.set(false);
    const problem = matchProblem(this.rows());
    this.error.set(problem);
    if (problem) return;
    const sure = await this.confirm.confirm({
      title: $localize`Accept the request?`,
      message: $localize`${this.recognizedCfu()}:cfu: CFU are recognised and the student starts from year ${this.entryYear()}:year:. The student is notified, and you can no longer change the answer.`,
      confirmLabel: $localize`Accept the request`,
    });
    if (sure) this.run(this.service.accept(sheet, this.entryYear(), this.note().trim() || null, this.matches()), $localize`The request has been accepted.`);
  }

  protected async reject(sheet: EvaluationSheet): Promise<void> {
    const reasons = this.note().trim();
    this.noteMissing.set(!reasons);
    this.error.set(null);
    if (!reasons) return;
    const sure = await this.confirm.confirm({
      title: $localize`Reject the request?`,
      message: $localize`The student reads your reasons, and you can no longer change the answer.`,
      confirmLabel: $localize`Reject the request`,
      danger: true,
    });
    if (sure) this.run(this.service.reject(sheet, reasons), $localize`The request has been rejected.`);
  }

  private run(action: Observable<EvaluationSheet>, done: string): void {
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
