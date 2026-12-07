import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CourseTableComponent } from '../../components/course-table.component';
import { CurriculumService } from '../../services/curriculum.service';

@Component({
  selector: 'app-curriculum',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, CourseTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <ui-page-header i18n-description [title]="degreeCourseName()" description="Courses of the degree, year by year." back="/catalog" backLabel="All degree courses" />
      @if (courses.isLoading()) {
        <ui-loading [rows]="8" />
      } @else if (courses.error()) {
        <ui-empty-state i18n-title i18n-text icon="fa-plug-circle-exclamation" title="The curriculum couldn't be loaded" text="Check your connection and reload the page." />
      } @else {
        <section class="panel panel--flush"><app-course-table [courses]="items()" /></section>
      }
    </div>
  `,
})
export class CurriculumPage {
  private readonly curriculum = inject(CurriculumService);

  /** Route parameter (withComponentInputBinding). */
  readonly degreeCourseName = input.required<string>();

  protected readonly courses = rxResource({
    params: () => this.degreeCourseName(),
    stream: ({ params }) => this.curriculum.getCoursesByDegreeCourse(params),
  });
  protected readonly items = computed(() => this.courses.value()?.content ?? []);
}
