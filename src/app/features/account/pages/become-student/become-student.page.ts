import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { SessionStore } from '../../../../core/session/session.store';
import { ToastService } from '../../../../shared/services/toast.service';
import { ExternalDegreeFieldsComponent } from '../../../../shared/external-degree/external-degree-fields.component';
import { askFor, asksForDegree, externalDegreeForm, externalDegreeOf } from '../../../../shared/external-degree/external-degree.model';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CurriculumChoiceComponent } from '../../../catalog/components/curriculum-choice.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { DEFAULT_ORDERING } from '../../models/account.model';
import { MyProfilesService } from '../../services/my-profiles.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  PROFILE_EXISTS: $localize`Your account already has a student profile.`,
};

/** /account/become-student: adds a student profile (and its study plan) to the signed-in account. */
@Component({
  selector: 'app-become-student',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, DegreeLevelPipe, DegreeTitlePipe, CurriculumChoiceComponent, ExternalDegreeFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './become-student.page.html',
})
export class BecomeStudentPage {
  protected readonly session = inject(SessionStore);
  private readonly profiles = inject(MyProfilesService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  private readonly catalogService = inject(CatalogService);
  private readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly catalogFailed = computed(() => serverFailed(this.catalog));
  protected readonly sortedDegreeCourses = computed(() => [...(valueOf(this.catalog) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly defaultOrdering = DEFAULT_ORDERING;

  protected readonly form = inject(NonNullableFormBuilder).group({
    degreeCourseName: ['', Validators.required],
    ordering: [DEFAULT_ORDERING, [Validators.required, Validators.maxLength(20)]],
    curriculum: [''],
    externalDegree: externalDegreeForm(inject(NonNullableFormBuilder)),
  });
  /** A master was chosen: the account may hold a bachelor of this university, or one of another. */
  protected readonly asksForDegree = signal(false);

  protected readonly saving = signal(false);
  protected readonly done = signal(false);
  protected readonly switching = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.form.controls.degreeCourseName.valueChanges.pipe(takeUntilDestroyed()).subscribe((name) => {
      const needed = asksForDegree(this.sortedDegreeCourses().find((course) => course.name === name)?.graduationClass);
      this.asksForDegree.set(needed);
      askFor(this.form.controls.externalDegree, needed);
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  protected submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.profiles.becomeStudent({ degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase(), curriculum: v.curriculum || null,
      externalDegree: externalDegreeOf(this.form.controls.externalDegree) }).subscribe({
      next: async () => {
        await this.session.refresh();
        this.saving.set(false);
        this.done.set(true);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        // CONFLICT_OF_INTEREST: the detail names the courses, shown as it comes
        this.error.set(localErrorMessage(err, $localize`The student profile could not be created.`, MESSAGES));
      },
    });
  }

  protected async switchToStudent(): Promise<void> {
    this.switching.set(true);
    try {
      await this.session.setActiveRole('ROLE_STUDENT');
      await this.router.navigateByUrl(this.session.home());
    } catch (err) {
      this.switching.set(false);
      this.toast.error(localErrorMessage(err as ApiError, $localize`The role could not be switched.`));
    }
  }
}
