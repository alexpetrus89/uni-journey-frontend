import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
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
import { CREDIT_STATUS_TEXT } from '../../models/credit-recognition.model';
import { DegreeChange, STATUS_TEXT } from '../../models/degree-change.model';
import { CreditRecognitionsService } from '../../services/credit-recognitions.service';
import { DegreeChangesService } from '../../services/degree-changes.service';

/**
 * /user_student/requests: every request the student has made, closed ones too, and the way to a new one. With them the credits already
 * earned in another master, whose file opens by itself.
 */
@Component({
  selector: 'app-my-requests',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, AttachmentListComponent, EvaluationAnswerComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-requests.page.html',
  styleUrl: './my-requests.page.scss',
})
export class MyRequestsPage {
  private readonly service = inject(DegreeChangesService);
  private readonly creditsService = inject(CreditRecognitionsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly requests = rxResource({ stream: () => this.service.mine() });
  protected readonly loaded = computed(() => valueOf(this.requests));
  protected readonly canAsk = computed(() => hasLink(this.loaded(), Rels.REQUEST_CHANGE));

  protected readonly credits = rxResource({ stream: () => this.creditsService.mine() });
  protected readonly creditFiles = computed(() => valueOf(this.credits) ?? []);

  protected readonly status = STATUS_TEXT;
  protected readonly creditStatus = CREDIT_STATUS_TEXT;
  protected readonly busy = signal(false);
  protected readonly error = signal<{ readonly id: string; readonly text: string | null } | null>(null);

  protected can(request: DegreeChange, rel: 'edit' | 'delete' | 'confirm' | 'withdraw-request'): boolean {
    return hasLink(request, rel);
  }

  protected async move(request: DegreeChange): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Move to the new degree course?`,
      message: $localize`Your current career is closed, its exam bookings are cancelled and results not published yet no longer count. A new career starts, with a new register, a new study plan and the recognised exams. You can't go back.`,
      confirmLabel: $localize`Confirm the change`,
      danger: true,
    });
    if (sure) this.run(request, this.service.confirm(request), $localize`You have moved to the new degree course.`);
  }

  protected async withdraw(request: DegreeChange): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Withdraw the request?`,
      message: request.status === 'ACCEPTED'
        ? $localize`You stay in your degree course, and the answer you were given no longer counts. The request stays among yours, and you can write a new one.`
        : $localize`Nobody will evaluate it. It stays among your requests, and you can write a new one.`,
      confirmLabel: $localize`Withdraw the request`,
      danger: true,
    });
    if (sure) this.run(request, this.service.withdraw(request), $localize`The request has been withdrawn.`);
  }

  protected async delete(request: DegreeChange): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Delete the draft?`,
      message: $localize`What you wrote and the files you attached are lost.`,
      confirmLabel: $localize`Delete the draft`,
      danger: true,
    });
    if (sure) this.run(request, this.service.delete(request), $localize`The draft has been deleted.`);
  }

  private run(request: DegreeChange, action: Observable<unknown>, done: string): void {
    this.error.set(null);
    this.busy.set(true);
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success(done);
        this.requests.reload();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set({ id: request.id, text: localErrorMessage(err, $localize`The operation could not be completed.`) });
      },
    });
  }
}
