import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { longDateFormatter } from '../../../../shared/long-date';
import { DateTileComponent } from '../../../../shared/ui/date-tile.component';
import { DaysLeftComponent } from '../../../../shared/ui/days-left.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { ExternalDegreeService } from '../../../careers/services/external-degree.service';
import { valueOf } from '../../../../shared/resource';
import { appealCfu, appealLabel, ExaminationAppeal } from '../../models/examination-appeal.model';
import { ExaminationAppealService } from '../../services/examination-appeal.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { AppealLabelPipe } from '../../pipes/appeal-label.pipe';

function isLocked(appeal: ExaminationAppeal): boolean {
  return !!appeal.opensOn || !!appeal.missingPrerequisites?.length;
}

/** Exam sessions of the courses in the student's plan; "Book" appears while the backend allows it. */
@Component({
  selector: 'app-appeals-available',
  imports: [DatePipe, AppealLabelPipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DateTileComponent, DaysLeftComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appeals-available.component.html',
})
export class AppealsAvailableComponent {
  protected readonly appealCfu = appealCfu;
  private readonly service = inject(ExaminationAppealService);
  private readonly externalDegrees = inject(ExternalDegreeService);
  private readonly toast = inject(ToastService);
  private readonly longDate = longDateFormatter();

  protected readonly appeals = rxResource({ stream: () => this.service.getAvailableAppeals() });
  protected readonly sorted = computed(() => [...(this.appeals.value() ?? [])].sort((a, b) => a.date.localeCompare(b.date)));
  protected readonly open = computed(() => this.sorted().filter((appeal) => !isLocked(appeal)));
  /** Lectures not over in this student's plan, or prerequisites still to pass: shown with the reason. */
  protected readonly notOpenYet = computed(() => this.sorted().filter(isLocked));
  /** Nothing can be booked while the degree of another university the student entered with is not verified. */
  private readonly externalDegree = rxResource({ stream: () => this.externalDegrees.mine() });
  protected readonly toVerify = computed(() => {
    const declaration = valueOf(this.externalDegree)?.declaration;
    return !!declaration && declaration.status !== 'VERIFIED';
  });
  protected readonly busyId = signal<number | null>(null);

  protected canBook(appeal: ExaminationAppeal): boolean {
    return hasLink(appeal, Rels.BOOK);
  }

  protected book(appeal: ExaminationAppeal): void {
    if (this.busyId() !== null || !this.canBook(appeal)) return;
    this.busyId.set(appeal.id);
    this.service.bookAppeal(appeal).subscribe({
      next: () => {
        this.busyId.set(null);
        this.appeals.update((list) => list?.filter((a) => a.id !== appeal.id));
        this.toast.success($localize`Booked: ${appealLabel(appeal)}, ${this.longDate(appeal.date)}.`);
      },
      error: (err: ApiError) => {
        this.busyId.set(null);
        this.toast.error(localErrorMessage(err, $localize`The booking failed. Try again.`));
      },
    });
  }
}
