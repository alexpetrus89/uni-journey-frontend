import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ToastService } from '../../../../shared/services/toast.service';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CurriculumChoiceComponent } from '../../../catalog/components/curriculum-choice.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { ExternalDegreePanelComponent } from '../../components/external-degree-panel.component';
import { CareerDocumentsComponent } from '../../components/career-documents.component';
import { Career, careerDocuments, careerProgress, currentCareer } from '../../models/career.model';
import { Careers, CareersService } from '../../services/careers.service';
import { DegreeLevelPipe, degreeTitle, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/** A single-cycle master counts as one: after a degree, both can be chosen. */
function isMaster(graduationClass: string | undefined): boolean {
  return graduationClass === 'MASTER' || graduationClass === 'SINGLE_CYCLE';
}

/**
 * /user_student/careers: the student's degree courses over time (bachelor, then master), each with
 * its register and booklet. After a completed bachelor the backend offers `enroll`: the student
 * chooses a master degree course and starts a new career with a new register. Each career also
 * offers its PDF documents (booklet, transcript, certificates).
 */
@Component({
  selector: 'app-careers',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, CareerDocumentsComponent, DegreeLevelPipe, DegreeTitlePipe, CurriculumChoiceComponent, ExternalDegreePanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './careers.page.html',
  styleUrl: './careers.page.scss',
})
export class CareersPage {
  private readonly service = inject(CareersService);
  private readonly toast = inject(ToastService);

  protected readonly careers = rxResource({ stream: () => this.service.mine() });
  protected readonly loaded = computed(() => valueOf(this.careers));
  private readonly items = computed(() => this.loaded()?.items ?? []);
  protected readonly current = computed(() => currentCareer(this.items()));
  protected readonly previous = computed(() => this.items().filter((career) => !career.current));
  protected readonly canEnroll = computed(() => hasLink(this.loaded(), Rels.ENROLL));
  /** A master already completed: the enrollment is then in another one, not the step after the bachelor. */
  protected readonly hasMaster = computed(() =>
    this.items().some((career) => career.status === 'GRADUATED' && isMaster(career.degreeCourse?.graduationClass)));

  private readonly catalogService = inject(CatalogService);
  private readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly catalogFailed = computed(() => serverFailed(this.catalog));
  /** Master degree courses the student has not taken: one left for another can be taken again. */
  protected readonly masters = computed(() => {
    const taken = new Set(this.items().filter((c) => c.status !== 'TRANSFERRED').map((c) => c.degreeCourse?.name));
    return (valueOf(this.catalog) ?? [])
      .filter((dc) => isMaster(dc.graduationClass) && !taken.has(dc.name))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    degreeCourseName: ['', Validators.required],
    ordering: ['ORD270', Validators.required],
    curriculum: [''],
  });

  protected readonly progress = careerProgress;

  protected hasDocuments(career: Career): boolean {
    return careerDocuments(career).length > 0;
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
    this.service.enroll(careers, { degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase(), curriculum: v.curriculum || null }).subscribe({
      next: (career) => {
        this.busy.set(false);
        this.form.reset();
        this.toast.success($localize`You are enrolled in ${degreeTitle(career.degreeCourse?.name ?? v.degreeCourseName)}. Your new register is ${career.register}.`);
        this.careers.reload();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The enrollment could not be completed.`));
      },
    });
  }
}
