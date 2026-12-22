import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CourseTypePipe } from '../../../../shared/pipes/course-type.pipe';
import { valueOf } from '../../../../shared/resource';
import { CourseCatalogItem } from '../../models/course-catalog.model';
import { CurriculumService } from '../../services/curriculum.service';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

@Component({
  selector: 'app-curriculum',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent, CourseTypePipe, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './curriculum.page.html',
  styleUrl: './curriculum.page.scss',
})
export class CurriculumPage {
  private readonly curriculum = inject(CurriculumService);

  /** Route parameter (withComponentInputBinding). */
  readonly degreeCourseName = input.required<string>();

  protected readonly courses = rxResource({
    params: () => this.degreeCourseName(),
    stream: ({ params }) => this.curriculum.getCoursesByDegreeCourse(params),
  });
  protected readonly items = computed(() => valueOf(this.courses)?.content ?? []);
  protected readonly failed = computed(() => this.courses.error() !== undefined);
  protected readonly totalCfu = computed(() => sumCfu(this.items()));
  protected readonly replaceable = computed(() => this.items().filter((c) => !c.mandatoryCourse).length);
  protected readonly years = computed(() =>
    [...new Set(this.items().map((c) => c.yearOfStudy))]
      .sort((a, b) => a - b)
      .map((year) => {
        const courses = this.items().filter((c) => c.yearOfStudy === year);
        return { year, courses, cfu: sumCfu(courses) };
      }),
  );
}

function sumCfu(courses: readonly CourseCatalogItem[]): number {
  return courses.reduce((sum, c) => sum + c.cfu, 0);
}
