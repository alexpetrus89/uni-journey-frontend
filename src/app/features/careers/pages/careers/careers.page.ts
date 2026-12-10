import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { CareerDocumentsComponent } from '../../components/career-documents.component';
import { Career, careerProgress, finalGradeLabel } from '../../models/career.model';
import { Careers, CareersService } from '../../services/careers.service';

/**
 * /user_student/careers: the student's degree courses over time (bachelor, then master), each with
 * its register and booklet. After a completed bachelor the backend offers `enroll`: the student
 * chooses a master degree course and starts a new career with a new register. Each career also
 * offers its PDF documents (booklet, transcript, certificates).
 */
@Component({
  selector: 'app-careers',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, CareerDocumentsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './careers.page.html',
  styleUrl: './careers.page.scss',
})
export class CareersPage {
  private readonly service = inject(CareersService);
  private readonly toast = inject(ToastService);

  protected readonly careers = rxResource({ stream: () => this.service.mine() });
  protected readonly items = computed(() => this.careers.value()?.items ?? []);
  protected readonly canEnroll = computed(() => hasLink(this.careers.value(), Rels.ENROLL));

  private readonly catalog = toSignal(inject(CatalogService).getCatalog(), { initialValue: [] });
  /** Master degree courses the student has never been enrolled in. */
  protected readonly masters = computed(() => {
    const taken = new Set(this.items().map((c) => c.degreeCourse?.name));
    return this.catalog()
      .filter((dc) => dc.graduationClass === 'MASTER' && !taken.has(dc.name))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    degreeCourseName: ['', Validators.required],
    ordering: ['ORD270', Validators.required],
  });

  protected readonly progress = careerProgress;
  protected readonly finalGrade = finalGradeLabel;

  /** Booklet link of a career: the current one is the default booklet, the others by register. */
  protected bookletQuery(career: Career): Record<string, string> | null {
    return career.current ? null : { register: career.register };
  }

  protected hasBooklet(career: Career): boolean {
    return hasLink(career, Rels.BOOKLET);
  }

  protected enroll(careers: Careers): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.error.set(null);
    this.busy.set(true);
    this.service.enroll(careers, { degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase() }).subscribe({
      next: (career) => {
        this.busy.set(false);
        this.form.reset();
        this.toast.success($localize`You are enrolled in ${career.degreeCourse?.name ?? v.degreeCourseName}. Your new register is ${career.register}.`);
        this.careers.reload();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The enrollment could not be completed.`));
      },
    });
  }
}
