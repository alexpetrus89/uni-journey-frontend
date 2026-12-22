import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { longDateFormatter } from '../../../../shared/long-date';
import { valueOf } from '../../../../shared/resource';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { GradeTileComponent } from '../../grade-tile.component';
import { resolveOutcomeResult, RESULT_LABEL } from '../../models/examination-outcome.model';
import { ExaminationOutcomeService } from '../../services/examination-outcome.service';
import { AppealLabelPipe } from '../../pipes/appeal-label.pipe';
import { appealLabel } from '../../models/examination-appeal.model';

/** Graded exams waiting for the student's decision. */
@Component({
  selector: 'app-outcomes-list',
  imports: [AppealLabelPipe, DatePipe, GradeTileComponent, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './outcomes-list.component.html',
})
export class OutcomesListComponent {
  private readonly service = inject(ExaminationOutcomeService);

  protected readonly outcomes = rxResource({ stream: () => this.service.getStudentOutcomes() });
  private readonly longDate = longDateFormatter();
  /** A search box only for a list too long to read at a glance. */
  protected readonly searchable = computed(() => (valueOf(this.outcomes)?.length ?? 0) > 5);
  protected readonly query = signal('');
  protected readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    return (this.outcomes.value() ?? [])
      .filter((o) => !q || `${appealLabel(o.appeal)} ${o.appeal.degreeCourse} ${this.longDate(o.appeal.date)}`.toLowerCase().includes(q))
      .map((o) => ({ outcome: o, result: resolveOutcomeResult(o) }));
  });
  protected readonly label = RESULT_LABEL;
}
