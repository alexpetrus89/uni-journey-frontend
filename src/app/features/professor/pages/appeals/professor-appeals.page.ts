import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, Observable } from 'rxjs';

import { HalPage, hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { longDateFormatter } from '../../../../shared/long-date';
import { DateTileComponent } from '../../../../shared/ui/date-tile.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { PagerComponent } from '../../../../shared/ui/pager.component';
import { AppealFilter, coursesByDegree, ProfessorAppeal, teachingKey, teachingLabel } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';
import { appealLabel } from '../../../examinations/models/examination-appeal.model';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

type View = 'upcoming' | 'grade' | 'all';

const FILTER: Record<View, AppealFilter> = { upcoming: 'UPCOMING', grade: 'TO_GRADE', all: 'ALL' };

/** Request for one page: the first page of a filter, or a paging link of the current page. */
type PageRequest = { view: View; from?: HalPage<ProfessorAppeal>; rel?: string; version: number };

@Component({
  selector: 'app-professor-appeals',
  imports: [AppealLabelPipe, DatePipe, DateTileComponent, ReactiveFormsModule, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, PagerComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './professor-appeals.page.html',
  styleUrl: './professor-appeals.page.scss',
})
export class ProfessorAppealsPage {
  private readonly teaching = inject(TeachingService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly longDate = longDateFormatter();

  /** ?view=grade from the overview (withComponentInputBinding). */
  readonly viewParam = input<string | undefined>(undefined, { alias: 'view' });

  protected readonly view = linkedSignal<View>(() => (this.viewParam() === 'grade' || this.viewParam() === 'all' ? (this.viewParam() as View) : 'upcoming'));
  private readonly request = linkedSignal<PageRequest>(() => ({ view: this.view(), version: 0 }));

  protected readonly page = rxResource({
    params: () => this.request(),
    stream: ({ params }): Observable<HalPage<ProfessorAppeal>> =>
      params.from && params.rel ? this.teaching.getAppealsPage(params.from, params.rel) : this.teaching.getAppeals(FILTER[params.view]),
  });
  protected readonly appeals = computed(() => valueOf(this.page)?.items ?? []);

  protected readonly courseList = rxResource({ stream: () => this.teaching.getCourses() });
  protected readonly courses = computed(() => valueOf(this.courseList) ?? []);
  protected readonly coursesByDegree = computed(() => coursesByDegree(this.courses()));
  /** "Schedule an exam" of the overview leads to #new-appeal: the form is then open. */
  protected readonly scheduling = toSignal(inject(ActivatedRoute).fragment.pipe(map((fragment) => fragment === 'new-appeal')), { initialValue: false });
  protected readonly expanded = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly minDate = tomorrowIso();
  protected readonly teachingKey = teachingKey;
  protected readonly teachingLabel = teachingLabel;

  protected readonly form = inject(NonNullableFormBuilder).group({
    courseId: ['', Validators.required],
    date: ['', Validators.required],
    description: ['', Validators.maxLength(255)],
  });

  protected setView(view: View): void {
    this.view.set(view);
  }

  protected goTo(rel: string): void {
    const from = valueOf(this.page);
    if (from) this.request.set({ view: this.view(), from, rel, version: this.request().version + 1 });
  }

  protected canDelete(a: ProfessorAppeal): boolean {
    return hasLink(a, Rels.DELETE);
  }

  protected canGrade(a: ProfessorAppeal): boolean {
    return hasLink(a, Rels.OUTCOMES);
  }

  protected toggle(a: ProfessorAppeal): void {
    this.expanded.update((id) => (id === a.id ? null : a.id));
  }

  protected create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { courseId: key, date, description } = this.form.getRawValue();
    const course = this.courses().find((c) => teachingKey(c) === key);
    if (!course || !hasLink(course, Rels.CREATE_APPEAL)) {
      this.toast.error($localize`You can't schedule exams for this course.`);
      return;
    }
    this.saving.set(true);
    this.teaching.createAppeal(course, { courseId: course.id, moduleId: course.moduleId ?? null, date, description: description.trim() || null }).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.form.reset({ courseId: key, date: '', description: '' });
        this.toast.success($localize`Exam scheduled: ${appealLabel(created)}, ${this.longDate(created.date)}.`);
        this.reload('upcoming');
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.toast.error(localErrorMessage(err, $localize`The exam could not be scheduled.`));
      },
    });
  }

  protected async remove(a: ProfessorAppeal): Promise<void> {
    if (!this.canDelete(a)) return;
    const ok = await this.confirm.confirm({
      title: $localize`Delete this exam session?`,
      message: $localize`${appealLabel(a)} on ${this.longDate(a.date)} will be removed. Nobody has booked it yet.`,
      confirmLabel: $localize`Delete session`,
      danger: true,
    });
    if (!ok) return;
    this.teaching.deleteAppeal(a).subscribe({
      next: () => {
        this.toast.success($localize`Exam session deleted.`);
        this.reload(this.view());
      },
      error: (err: ApiError) => this.toast.error(localErrorMessage(err, $localize`The session could not be deleted.`)),
    });
  }

  private reload(view: View): void {
    this.view.set(view);
    this.request.set({ view, version: this.request().version + 1 });
  }
}

function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
