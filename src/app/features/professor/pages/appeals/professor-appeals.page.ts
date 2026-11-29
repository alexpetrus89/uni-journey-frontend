import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ProfessorAppeal, TeachingCourse, todayIso } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';

type View = 'upcoming' | 'grade' | 'all';

@Component({
  selector: 'app-professor-appeals',
  standalone: true,
  templateUrl: './professor-appeals.page.html',
  styleUrls: ['../../../../shared/styles/management.scss'],
  imports: [RouterModule, ReactiveFormsModule],
})
export class ProfessorAppealsPage implements OnInit {
  private readonly teaching = inject(TeachingService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly courses = signal<TeachingCourse[]>([]);
  readonly appeals = signal<ProfessorAppeal[]>([]);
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

  readonly visible = computed(() => {
    const today = todayIso();
    const list = this.appeals();
    switch (this.view()) {
      case 'upcoming': return list.filter(a => a.date > today).sort((a, b) => a.date.localeCompare(b.date));
      case 'grade':    return list.filter(a => a.date <= today && a.students.length > 0);
      default:         return list;
    }
  });

  ngOnInit(): void {
    const v = this.route.snapshot.queryParamMap.get('view');
    if (v === 'grade' || v === 'all') this.view.set(v);
    this.teaching.getCourses().subscribe({ next: c => this.courses.set(c) });
    this.load();
  }

  isPast(a: ProfessorAppeal): boolean {
    return a.date <= todayIso();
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
    this.saving.set(true);
    this.teaching.createAppeal({ courseId, date, description: description.trim() || null }).subscribe({
      next: created => {
        this.saving.set(false);
        this.appeals.update(list => [created, ...list]);
        this.form.reset({ courseId, date: '', description: '' });
        this.view.set('upcoming');
        this.toast.success(`Appeal for "${created.course}" scheduled on ${created.date}.`);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.toast.error(err?.message ?? 'Could not create the appeal.');
      },
    });
  }

  remove(a: ProfessorAppeal): void {
    if (!confirm(`Delete the appeal of "${a.course}" on ${a.date}?`)) return;
    this.teaching.deleteAppeal(a.id).subscribe({
      next: () => {
        this.appeals.update(list => list.filter(x => x.id !== a.id));
        this.toast.success('Appeal deleted.');
      },
      error: (err: ApiError) => this.toast.error(err?.message ?? 'Could not delete the appeal.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.teaching.getAppeals().subscribe({
      next: list => {
        this.appeals.set(list);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.error.set(err?.message ?? 'Could not load your appeals.');
        this.loading.set(false);
      },
    });
  }
}

function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
