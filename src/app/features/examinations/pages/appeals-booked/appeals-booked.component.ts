import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { daysUntil } from '../../../../shared/days-until';
import { longDateFormatter } from '../../../../shared/long-date';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { DateTileComponent } from '../../../../shared/ui/date-tile.component';
import { DaysLeftComponent } from '../../../../shared/ui/days-left.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { appealLabel, ExaminationAppeal } from '../../models/examination-appeal.model';
import { ExaminationAppealService } from '../../services/examination-appeal.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { AppealLabelPipe } from '../../pipes/appeal-label.pipe';

/** The student's bookings; each can be cancelled until the day before the exam (link `cancel-booking`). */
@Component({
  selector: 'app-appeals-booked',
  imports: [AppealLabelPipe, DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DateTileComponent, DaysLeftComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appeals-booked.component.html',
  styleUrl: './appeals-booked.component.scss',
})
export class AppealsBookedComponent {
  private readonly service = inject(ExaminationAppealService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly longDate = longDateFormatter();

  protected readonly appeals = rxResource({ stream: () => this.service.getBookedAppeals() });
  protected readonly sorted = computed(() => [...(this.appeals.value() ?? [])].sort((a, b) => a.date.localeCompare(b.date)));
  protected readonly upcoming = computed(() => this.sorted().filter((appeal) => daysUntil(appeal.date) >= 0));
  /** The backend keeps the sessions already held: most recent first, apart from the next ones. */
  protected readonly past = computed(() => this.sorted().filter((appeal) => daysUntil(appeal.date) < 0).reverse());
  protected readonly busyId = signal<number | null>(null);

  protected canCancel(appeal: ExaminationAppeal): boolean {
    return hasLink(appeal, Rels.CANCEL_BOOKING);
  }

  protected async cancel(appeal: ExaminationAppeal): Promise<void> {
    if (this.busyId() !== null || !this.canCancel(appeal)) return;
    const ok = await this.confirm.confirm({
      title: $localize`Cancel this booking?`,
      message: $localize`You will no longer be on the list for ${appealLabel(appeal)} on ${this.longDate(appeal.date)}. You can book again while bookings are open.`,
      confirmLabel: $localize`Cancel booking`,
      cancelLabel: $localize`Keep it`,
      danger: true,
    });
    if (!ok) return;
    this.busyId.set(appeal.id);
    this.service.cancelBooking(appeal).subscribe({
      next: () => {
        this.busyId.set(null);
        this.appeals.update((list) => list?.filter((a) => a.id !== appeal.id));
        this.toast.success($localize`Booking cancelled: ${appealLabel(appeal)}.`);
      },
      error: (err: ApiError) => {
        this.busyId.set(null);
        this.toast.error(localErrorMessage(err, $localize`The booking could not be cancelled. Try again.`));
      },
    });
  }
}
