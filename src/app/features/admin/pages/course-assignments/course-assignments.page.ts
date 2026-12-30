import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { AssignedProfessor, CourseAssignment, CourseModuleAssignment, missingProfessors, needsProfessor } from '../../models/course-assignment.model';
import { DegreeDutiesComponent } from './degree-duties.component';
import { CourseAssignmentsService } from '../../services/course-assignments.service';

type Taught = CourseAssignment | CourseModuleAssignment;

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  CONFLICT_OF_INTEREST: $localize`This professor is also a student with this course in their study plan: they can't teach it.`,
  RESOURCE_NOT_FOUND: $localize`The course or the professor no longer exists. Reload the page.`,
};

/**
 * /user_admin/courses: who teaches each course of a degree course, and each module of an integrated
 * course. The degree course is in the address (`?degree=`), the first of the catalog otherwise.
 */
@Component({
  selector: 'app-course-assignments',
  imports: [NgTemplateOutlet, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeDutiesComponent, DegreeLevelPipe, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './course-assignments.page.html',
  styleUrl: './course-assignments.page.scss',
})
export class CourseAssignmentsPage {
  private readonly service = inject(CourseAssignmentsService);
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  /** Query parameter: the degree course on screen. */
  readonly degree = input<string>();

  protected readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly degreeCourses = computed(() => [...(valueOf(this.catalog) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly selected = computed(() => this.degree() || this.degreeCourses()[0]?.name);

  protected readonly courses = rxResource({ params: () => this.selected(), stream: ({ params }) => this.service.list(params) });
  protected readonly professors = rxResource({ stream: () => this.service.professors() });
  protected readonly professorItems = computed(() => valueOf(this.professors) ?? []);

  private readonly items = computed(() => valueOf(this.courses) ?? []);
  protected readonly courseCount = computed(() => this.items().length);
  protected readonly missing = computed(() => this.items().reduce((sum, course) => sum + missingProfessors(course), 0));
  /** Only the courses that still need a professor. */
  protected readonly onlyMissing = signal(false);
  protected readonly years = computed(() => {
    const shown = this.onlyMissing() ? this.items().filter((course) => missingProfessors(course) > 0) : this.items();
    return [...new Set(shown.map((c) => c.yearOfStudy))]
      .sort((a, b) => a - b)
      .map((year) => ({ year, courses: shown.filter((c) => c.yearOfStudy === year) }));
  });

  /** The course or module whose professor is being chosen; closed when the degree course changes. */
  protected readonly editing = linkedSignal<string | undefined, string | null>({ source: this.selected, computation: () => null });
  protected readonly choice = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly needsProfessor = needsProfessor;

  protected nameOf(professor: AssignedProfessor): string {
    return `${professor.firstName} ${professor.lastName}`;
  }

  protected canAssign(taught: Taught): boolean {
    return hasLink(taught, Rels.ASSIGN_PROFESSOR);
  }

  protected canUnassign(taught: Taught): boolean {
    return hasLink(taught, Rels.UNASSIGN_PROFESSOR);
  }

  protected show(degree: string): void {
    void this.router.navigate([], { queryParams: { degree }, queryParamsHandling: 'merge' });
  }

  protected open(taught: Taught): void {
    this.error.set(null);
    this.choice.set(taught.professor?.active ? taught.professor.professorCode : '');
    this.editing.set(taught.id);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected save(taught: Taught): void {
    const code = this.choice();
    if (!code) {
      this.error.set($localize`Choose a professor.`);
      return;
    }
    if (code === taught.professor?.professorCode) {
      this.close();
      return;
    }
    const professor = this.professorItems().find((p) => p.professorCode === code);
    this.run(this.service.assign(taught, code), $localize`${professor?.firstName} ${professor?.lastName} now teaches ${taught.name}.`);
  }

  protected async remove(taught: Taught): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Leave ${taught.name} without a professor?`,
      message: $localize`Nobody can schedule new exams for it until you assign another professor. Exams already scheduled stay with the professor who created them.`,
      confirmLabel: $localize`:course assignment|:Remove professor`,
      danger: true,
    });
    if (ok) this.run(this.service.unassign(taught), $localize`${taught.name} has no professor now.`);
  }

  private run(call: Observable<CourseAssignment>, success: string): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.courses.update((list) => list?.map((course) => (course.id === updated.id ? updated : course)));
        this.close();
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The professor could not be changed.`, MESSAGES));
      },
    });
  }
}
