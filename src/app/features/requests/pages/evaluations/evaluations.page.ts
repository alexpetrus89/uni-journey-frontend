import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { STATUS_TEXT } from '../../models/degree-change.model';
import { EvaluationsService } from '../../services/evaluations.service';

/** /user_professor/degree-changes: the requests for the degree courses entrusted to the professor, those to evaluate first. */
@Component({
  selector: 'app-evaluations',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './evaluations.page.html',
  // no date tile before the text: on a phone the button starts at the margin
  styles: '.list .row-end { padding-inline-start: 0; }',
})
export class EvaluationsPage {
  private readonly service = inject(EvaluationsService);

  protected readonly resource = rxResource({ stream: () => this.service.list() });
  protected readonly requests = computed(() => valueOf(this.resource));
  protected readonly sections = computed(() => {
    const all = this.requests() ?? [];
    const answered = all.filter((request) => request.status !== 'SUBMITTED');
    return [
      { id: 'waiting-title', title: $localize`To evaluate`, requests: all.filter((request) => request.status === 'SUBMITTED') },
      ...(answered.length ? [{ id: 'answered-title', title: $localize`Already answered`, requests: answered }] : []),
    ];
  });
  protected readonly status = STATUS_TEXT;
}
