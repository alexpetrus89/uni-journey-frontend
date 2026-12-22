import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { computeBookletSummary } from '../../models/examination.model';
import { ExaminationService } from '../../services/examination.service';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/**
 * The student's record of passed exams, most recent first, with the CFU-weighted averages, and the
 * integrated courses in progress (modules passed, modules missing, deadline).
 * `?register=` shows the booklet of another of the student's careers (linked from Careers).
 */
@Component({
  selector: 'app-booklet',
  imports: [DatePipe, DecimalPipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './booklet.component.html',
  styleUrl: './booklet.component.scss',
})
export class BookletComponent {
  private readonly service = inject(ExaminationService);

  /** Query parameter: the register of another career of the student (none: the current one). */
  readonly register = input<string | undefined>();

  protected readonly booklet = rxResource({
    params: () => ({ register: this.register() ?? null }),
    stream: ({ params }) => this.service.getBooklet(params.register),
  });
  protected readonly partials = rxResource({
    params: () => ({ register: this.register() ?? null }),
    stream: ({ params }) => this.service.getPartialExams(params.register),
  });
  protected readonly inProgress = computed(() => this.partials.value() ?? []);
  protected readonly entries = computed(() => [...(this.booklet.value() ?? [])].sort((a, b) => b.date.localeCompare(a.date)));
  protected readonly summary = computed(() => computeBookletSummary(this.entries()));

  /** Lines of the grades chart: the pass mark, the middle, the top grade. */
  protected readonly marks = [18, 24, 30];
  protected readonly timeline = computed(() => [...this.entries()].reverse());

  /** Position of a grade in the chart, from the pass mark (0%) to the top grade (100%). */
  protected height(grade: number): number {
    return ((grade - 18) / 12) * 100;
  }
}
