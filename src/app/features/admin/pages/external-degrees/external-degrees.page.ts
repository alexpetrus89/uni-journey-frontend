import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DECLARATION_STATUS } from '../../../../shared/external-degree/external-degree.model';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { PagerComponent } from '../../../../shared/ui/pager.component';
import { ExternalDegreesService, StudentDegree } from '../../services/external-degrees.service';

/** /user_admin/external-degrees: the bachelor's degrees of other universities that let students into a master, to verify or reject. */
@Component({
  selector: 'app-external-degrees',
  imports: [DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, PagerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './external-degrees.page.html',
  styles: `
    li:has(.rejection) { flex-wrap: wrap; }
    .rejection { flex-basis: 100%; }
  `,
})
export class ExternalDegreesPage {
  private readonly service = inject(ExternalDegreesService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly status = DECLARATION_STATUS;
  protected readonly degrees = rxResource({ stream: () => this.service.list(20) });
  protected readonly current = computed(() => valueOf(this.degrees));

  /** The student whose degree is being rejected: the reasons are asked under it. */
  protected readonly rejecting = signal<string | null>(null);
  protected readonly reasons = signal('');
  protected readonly reasonsMissing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected canDecide(degree: StudentDegree): boolean {
    return hasLink(degree, Rels.APPROVE);
  }

  protected async verify(degree: StudentDegree): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Is this degree verified?`,
      message: $localize`${degree.firstName} ${degree.lastName} will be able to book exams. It cannot be undone.`,
      confirmLabel: $localize`The degree is verified`,
    });
    if (sure) this.run(this.service.verify(degree), $localize`Degree verified. The student is told by e-mail.`);
  }

  protected openRejection(degree: StudentDegree): void {
    this.error.set(null);
    this.reasons.set('');
    this.reasonsMissing.set(false);
    this.rejecting.set(degree.studentId);
  }

  protected reject(degree: StudentDegree): void {
    const reasons = this.reasons().trim();
    this.reasonsMissing.set(!reasons);
    if (reasons) this.run(this.service.reject(degree, reasons), $localize`Degree rejected. The student reads the reasons by e-mail and can correct it.`);
  }

  protected goTo(rel: string): void {
    const current = this.current();
    if (current) this.service.page(current, rel).subscribe((page) => this.degrees.set(page));
  }

  private run(call: Observable<StudentDegree>, success: string): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (decided) => {
        this.busy.set(false);
        this.rejecting.set(null);
        this.degrees.update((page) => page && { ...page, items: page.items.map((item) => (item.studentId === decided.studentId ? decided : item)) });
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The answer could not be saved.`));
      },
    });
  }
}
