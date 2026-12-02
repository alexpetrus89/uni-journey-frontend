import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { computeBookletSummary } from '../../models/examination.model';
import { ExaminationService } from '../../services/examination.service';

/** The student's record of passed exams, most recent first, with the CFU-weighted averages. */
@Component({
  selector: 'app-booklet',
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booklet.component.html',
  styleUrl: './booklet.component.scss',
})
export class BookletComponent {
  private readonly service = inject(ExaminationService);

  protected readonly booklet = rxResource({ stream: () => this.service.getBooklet() });
  protected readonly entries = computed(() => [...(this.booklet.value() ?? [])].sort((a, b) => b.date.localeCompare(a.date)));
  protected readonly summary = computed(() => computeBookletSummary(this.entries()));
}
