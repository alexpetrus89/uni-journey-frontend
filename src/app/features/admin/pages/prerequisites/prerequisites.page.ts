import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { CoursePrerequisites, PrerequisiteItem } from '../../models/prerequisite.model';
import { PrerequisitesService } from '../../services/prerequisites.service';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  RESOURCE_NOT_FOUND: $localize`The course no longer exists. Reload the page.`,
  PREREQUISITE_NOT_ALLOWED: $localize`This course can't come first: it is taught later, or it already needs this one and neither exam could ever be taken.`,
};

/**
 * /user_admin/prerequisites: which exams come before which others, one degree course at a time. The degree course
 * is in the address (`?degree=`), the first of the catalog otherwise. What may be added is said by the backend.
 */
@Component({
  selector: 'app-prerequisites',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeLevelPipe, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './prerequisites.page.html',
  styleUrl: './prerequisites.page.scss',
})
export class PrerequisitesPage {
  private readonly service = inject(PrerequisitesService);
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  /** Query parameter: the degree course on screen. */
  readonly degree = input<string>();

  protected readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly degreeCourses = computed(() => [...(valueOf(this.catalog) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly selected = computed(() => this.degree() || this.degreeCourses()[0]?.name);

  protected readonly courses = rxResource({ params: () => this.selected(), stream: ({ params }) => this.service.list(params) });
  private readonly items = computed(() => valueOf(this.courses) ?? []);
  protected readonly courseCount = computed(() => this.items().length);
  protected readonly count = computed(() => this.items().reduce((sum, course) => sum + course.prerequisites.length, 0));
  protected readonly onlyWith = signal(false);
  protected readonly years = computed(() => {
    const shown = this.onlyWith() ? this.items().filter((course) => course.prerequisites.length > 0) : this.items();
    return [...new Set(shown.map((c) => c.yearOfStudy))]
      .sort((a, b) => a - b)
      .map((year) => ({ year, courses: shown.filter((c) => c.yearOfStudy === year) }));
  });

  /** The course getting a new prerequisite; closed when the degree course changes. */
  protected readonly editing = linkedSignal<string | undefined, string | null>({ source: this.selected, computation: () => null });
  protected readonly choice = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected show(degree: string): void {
    void this.router.navigate([], { queryParams: { degree }, queryParamsHandling: 'merge' });
  }

  protected open(course: CoursePrerequisites): void {
    this.error.set(null);
    this.choice.set('');
    this.editing.set(course.id);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected add(course: CoursePrerequisites): void {
    const candidate = course.candidates.find((c) => c.id === this.choice());
    if (!candidate) {
      this.error.set($localize`Choose a course.`);
      return;
    }
    this.run(this.service.add(candidate), $localize`${candidate.name} now comes before ${course.name}.`);
  }

  /** No question first: adding it back takes a moment, and no booking changes. */
  protected remove(course: CoursePrerequisites, prerequisite: PrerequisiteItem): void {
    this.run(this.service.remove(prerequisite), $localize`${prerequisite.name} is no longer needed before ${course.name}.`);
  }

  private run(call: Observable<readonly CoursePrerequisites[]>, success: string): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.courses.set(updated);
        this.close();
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        const message = localErrorMessage(err, $localize`The prerequisites could not be changed.`, MESSAGES);
        if (this.editing()) this.error.set(message);
        else this.toast.error(message);
      },
    });
  }
}
