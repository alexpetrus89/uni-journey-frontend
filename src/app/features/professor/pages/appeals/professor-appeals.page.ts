import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { HalPage, hasLink, Rels } from '../../../../core/hal/hal.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { AppealFilter, ProfessorAppeal, TeachingCourse } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';

type View = 'upcoming' | 'grade' | 'all';

const FILTER_BY_VIEW: Record<View, AppealFilter> = {
  upcoming: 'UPCOMING',
  grade: 'TO_GRADE',
  all: 'ALL',
};

@Component({
    selector: 'app-professor-appeals',
    templateUrl: './professor-appeals.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule, ReactiveFormsModule]
})
export class ProfessorAppealsPage implements OnInit {
  private readonly teaching = inject(TeachingService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly rels = Rels;
  readonly courses = signal<TeachingCourse[]>([]);
  /** Current page, filtered and paged by the backend. */
  readonly page = signal<HalPage<ProfessorAppeal> | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly view = signal<View>('upcoming');
  readonly expanded = signal<number | null>(null);
  readonly minDate = tomorrowIso();

  readonly form = this.fb.nonNullable.group({
    courseId: ['', Validators.required],
    date: ['', Validators.required],
    description: ['', Validators.maxLength(255)],
  });

  ngOnInit(): void {
    const v = this.route.snapshot.queryParamMap.get('view');
    if (v === 'grade' || v === 'all') this.view.set(v);
    this.teaching.getCourses().subscribe({ next: c => this.courses.set(c) });
    this.load();
  }

  appeals(): readonly ProfessorAppeal[] {
    return this.page()?.items ?? [];
  }

  /** Buttons follow the links sent by the backend. */
  canDelete(a: ProfessorAppeal): boolean {
    return hasLink(a, Rels.DELETE);
  }

  canGrade(a: ProfessorAppeal): boolean {
    return hasLink(a, Rels.OUTCOMES);
  }

  hasPage(rel: string): boolean {
    const page = this.page();
    return !!page && hasLink({ _links: page.links }, rel);
  }

  setView(view: View): void {
    if (this.view() === view) return;
    this.view.set(view);
    this.load();
  }

  goTo(rel: string): void {
    const current = this.page();
    if (!current) return;
    this.loading.set(true);
    this.teaching.getAppealsPage(current, rel).subscribe({
      next: page => this.show(page),
      error: (err: ApiError) => this.fail(err),
    });
  }

  toggle(a: ProfessorAppeal): void {
    this.expanded.update(id => (id === a.id ? null : a.id));
  }

  create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { courseId, date, description } = this.form.getRawValue();
    const course = this.courses().find(c => c.id === courseId);
    if (!course || !hasLink(course, Rels.CREATE_APPEAL)) {
      this.toast.error('You cannot schedule appeals for this course.');
      return;
    }
    this.saving.set(true);
    this.teaching.createAppeal(course, { courseId, date, description: description.trim() || null }).subscribe({
      next: created => {
        this.saving.set(false);
        this.form.reset({ courseId, date: '', description: '' });
        this.view.set('upcoming');
        this.load();
        this.toast.success(`Appeal for "${created.course}" scheduled on ${created.date}.`);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.toast.error(err?.message ?? 'Could not create the appeal.');
      },
    });
  }

  remove(a: ProfessorAppeal): void {
    if (!this.canDelete(a)) return;
    if (!confirm(`Delete the appeal of "${a.course}" on ${a.date}?`)) return;
    this.teaching.deleteAppeal(a).subscribe({
      next: () => {
        this.toast.success('Appeal deleted.');
        this.load();
      },
      error: (err: ApiError) => this.toast.error(err?.message ?? 'Could not delete the appeal.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.teaching.getAppeals(FILTER_BY_VIEW[this.view()]).subscribe({
      next: page => this.show(page),
      error: (err: ApiError) => this.fail(err),
    });
  }

  private show(page: HalPage<ProfessorAppeal>): void {
    this.page.set(page);
    this.loading.set(false);
  }

  private fail(err: ApiError): void {
    this.error.set(err?.message ?? 'Could not load your appeals.');
    this.loading.set(false);
  }
}

function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
