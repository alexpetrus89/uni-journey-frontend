import { Component, computed, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { switchMap } from 'rxjs';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { AppealOutcome, MAX_GRADE, MIN_PASSING_GRADE, ProfessorAppeal } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';

/** Editable copy of a report row. */
interface Draft {
  present: boolean;
  grade: number;
  withHonors: boolean;
}

@Component({
    selector: 'app-appeal-results',
    templateUrl: './appeal-results.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule, FormsModule]
})
export class AppealResultsPage implements OnInit {
  private readonly teaching = inject(TeachingService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly maxGrade = MAX_GRADE;
  readonly appealId = Number(this.route.snapshot.paramMap.get('id'));
  readonly appeal = signal<ProfessorAppeal | null>(null);
  readonly rows = signal<AppealOutcome[]>([]);
  readonly drafts = signal<Record<string, Draft>>({});
  readonly saving = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(true);

  readonly gradedCount = computed(() => this.rows().filter(r => r.graded).length);

  ngOnInit(): void {
    // the appeal's `outcomes` link leads to the report: no URL built here
    this.teaching.getAppeal(this.appealId).pipe(
      switchMap(appeal => {
        this.appeal.set(appeal);
        return this.teaching.getOutcomes(appeal);
      }),
    ).subscribe({
      next: rows => {
        this.rows.set([...rows]);
        this.drafts.set(Object.fromEntries(rows.map(r => [r.register, toDraft(r)])));
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err?.message ?? 'Could not load the appeal report.');
        this.loading.set(false);
      },
    });
  }

  /** A row can be edited while the backend offers its `record` link. */
  canRecord(row: AppealOutcome): boolean {
    return hasLink(row, Rels.RECORD);
  }

  draft(register: string): Draft {
    return this.drafts()[register];
  }

  onPresentChange(register: string, present: boolean): void {
    this.patch(register, present ? { present } : { present, grade: 0, withHonors: false });
  }

  onGradeChange(register: string, grade: number): void {
    const g = Math.max(0, Math.min(MAX_GRADE, Math.round(Number(grade) || 0)));
    this.patch(register, g < MAX_GRADE ? { grade: g, withHonors: false } : { grade: g });
  }

  onHonorsChange(register: string, withHonors: boolean): void {
    this.patch(register, { withHonors });
  }

  isDirty(row: AppealOutcome): boolean {
    const d = this.draft(row.register);
    return !row.graded || d.present !== row.present || d.grade !== row.grade || d.withHonors !== row.withHonors;
  }

  resultLabel(row: AppealOutcome): string {
    if (!row.graded) return 'Not graded';
    if (!row.present) return 'Absent';
    if (row.grade < MIN_PASSING_GRADE) return 'Insufficient';
    return row.withHonors ? '30 cum laude' : `${row.grade}/30`;
  }

  save(row: AppealOutcome): void {
    if (!this.canRecord(row)) return;
    const d = this.draft(row.register);
    this.saving.set(row.register);
    this.teaching.recordOutcome(row, d).subscribe({
      next: saved => {
        this.saving.set(null);
        this.rows.update(list => list.map(r => (r.register === saved.register ? saved : r)));
        this.patch(saved.register, toDraft(saved));
        this.toast.success(`Result saved for ${saved.register}.`);
      },
      error: (err: ApiError) => {
        this.saving.set(null);
        this.toast.error(err?.message ?? 'Could not save the result.');
      },
    });
  }

  private patch(register: string, change: Partial<Draft>): void {
    this.drafts.update(all => ({ ...all, [register]: { ...all[register], ...change } }));
  }
}

function toDraft(r: AppealOutcome): Draft {
  return { present: r.graded ? r.present : true, grade: r.grade, withHonors: r.withHonors };
}
