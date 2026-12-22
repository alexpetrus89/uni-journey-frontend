import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map, switchMap } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { longDateFormatter } from '../../../../shared/long-date';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { appealLabel } from '../../../examinations/models/examination-appeal.model';
import { AppealOutcome, MAX_GRADE, MIN_PASSING_GRADE, resultFigures } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

/** Editable copy of a report row. */
interface Draft {
  readonly present: boolean;
  readonly grade: number;
  readonly withHonors: boolean;
}

/** Results of one exam session. A row can be edited while the backend sends its `record` link. */
@Component({
  selector: 'app-appeal-results',
  imports: [DecimalPipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './appeal-results.page.html',
  styleUrl: './appeal-results.page.scss',
})
export class AppealResultsPage {
  private readonly teaching = inject(TeachingService);
  private readonly toast = inject(ToastService);

  private readonly longDate = longDateFormatter();

  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly maxGrade = MAX_GRADE;
  protected readonly passMark = MIN_PASSING_GRADE;

  /** The appeal's `outcomes` link leads to the report: no URL is built here. */
  protected readonly report = rxResource({
    params: () => Number(this.id()),
    stream: ({ params }) =>
      this.teaching.getAppeal(params).pipe(
        switchMap((appeal) => this.teaching.getOutcomes(appeal).pipe(map((rows) => ({ appeal, rows: [...rows] })))),
      ),
  });
  protected readonly serverFailed = computed(() => serverFailed(this.report));
  protected readonly appeal = computed(() => valueOf(this.report)?.appeal ?? null);
  protected readonly session = computed(() => {
    const appeal = this.appeal();
    return appeal ? `${capitalized(appealLabel(appeal))} · ${appeal.degreeCourse} · ${this.longDate(appeal.date)}` : null;
  });
  protected readonly rows = signal<AppealOutcome[]>([]);
  protected readonly drafts = signal<Record<string, Draft>>({});
  protected readonly savingRegister = signal<string | null>(null);
  protected readonly figures = computed(() => resultFigures(this.rows()));

  constructor() {
    effect(() => {
      const rows = valueOf(this.report)?.rows ?? [];
      this.rows.set(rows);
      this.drafts.set(Object.fromEntries(rows.map((r) => [r.register, toDraft(r)])));
    });
  }

  protected canRecord(row: AppealOutcome): boolean {
    return hasLink(row, Rels.RECORD);
  }

  protected draft(register: string): Draft {
    return this.drafts()[register];
  }

  protected setPresent(register: string, present: boolean): void {
    this.patch(register, present ? { present } : { present, grade: 0, withHonors: false });
  }

  protected setGrade(register: string, raw: string): void {
    const grade = Math.max(0, Math.min(MAX_GRADE, Math.round(Number(raw) || 0)));
    this.patch(register, grade < MAX_GRADE ? { grade, withHonors: false } : { grade });
  }

  protected setHonours(register: string, withHonors: boolean): void {
    this.patch(register, { withHonors });
  }

  protected isDirty(row: AppealOutcome): boolean {
    const d = this.draft(row.register);
    return !row.graded || d.present !== row.present || d.grade !== row.grade || d.withHonors !== row.withHonors;
  }

  protected status(row: AppealOutcome): { label: string; tone: string } {
    if (row.resolved) return { label: $localize`Closed by the student`, tone: 'badge--primary' };
    if (!row.graded) return { label: $localize`To grade`, tone: 'badge--warning' };
    if (!row.present) return { label: $localize`Absent`, tone: '' };
    if (row.grade < MIN_PASSING_GRADE) return { label: $localize`Not passed`, tone: 'badge--danger' };
    return { label: row.withHonors ? $localize`30 cum laude` : $localize`${row.grade} / 30`, tone: 'badge--success' };
  }

  protected save(row: AppealOutcome): void {
    if (!this.canRecord(row)) return;
    this.savingRegister.set(row.register);
    this.teaching.recordOutcome(row, this.draft(row.register)).subscribe({
      next: (saved) => {
        this.savingRegister.set(null);
        this.rows.update((list) => list.map((r) => (r.register === saved.register ? saved : r)));
        this.patch(saved.register, toDraft(saved));
        this.toast.success($localize`Saved for ${saved.firstName ?? ''} ${saved.lastName ?? saved.register}. The student has been notified.`);
      },
      error: (err: ApiError) => {
        this.savingRegister.set(null);
        this.toast.error(localErrorMessage(err, $localize`The result could not be saved.`));
      },
    });
  }

  private patch(register: string, change: Partial<Draft>): void {
    this.drafts.update((all) => ({ ...all, [register]: { ...all[register], ...change } }));
  }
}

function toDraft(r: AppealOutcome): Draft {
  return { present: r.graded ? r.present : true, grade: r.grade, withHonors: r.withHonors };
}

/** The catalogue stores course names in lower case. */
function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
