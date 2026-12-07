import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { CourseTypePipe } from '../../../shared/pipes/course-type.pipe';

export interface CourseRow {
  readonly name: string;
  readonly type: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly mandatoryCourse: boolean;
  readonly degreeCourse?: string;
}

/** Courses grouped by year of study, with the CFU of each year and of the whole list. */
@Component({
  selector: 'app-course-table',
  imports: [CourseTypePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-wrap">
      <table class="table table--fixed">
        <thead>
          <tr>
            <th i18n scope="col">Course</th>
            @if (showDegreeCourse()) { <th i18n scope="col" class="col-degree hide-sm">Degree course</th> }
            <th i18n scope="col" class="col-type">Type</th>
            <th i18n scope="col" class="num col-cfu">CFU</th>
          </tr>
        </thead>
        @for (year of years(); track year.year) {
          <tbody>
            <tr class="year"><th i18n [attr.colspan]="columns()" scope="rowgroup">Year {{ year.year }} <span class="muted">· {{ year.cfu }} CFU</span></th></tr>
            @for (course of year.courses; track course.name) {
              <tr>
                <td>
                  {{ course.name }}
                  @if (course.mandatoryCourse) { <span i18n-title i18n class="badge" title="Mandatory: it can't be replaced">Mandatory</span> }
                </td>
                @if (showDegreeCourse()) { <td class="muted hide-sm">{{ course.degreeCourse }}</td> }
                <td><span class="badge badge--primary">{{ course.type | courseType }}</span></td>
                <td class="num">{{ course.cfu }}</td>
              </tr>
            }
          </tbody>
        }
        <tfoot>
          <tr><td i18n [attr.colspan]="columns() - 1">Total</td><td i18n class="num">{{ total() }} CFU</td></tr>
        </tfoot>
      </table>
    </div>
  `,
  styles: `
    .year th { background: var(--color-surface-sunken); color: var(--color-ink); font-family: var(--font-serif); font-size: var(--text-md); }
    td .badge { margin-left: var(--space-2); }
  `,
})
export class CourseTableComponent {
  readonly courses = input.required<readonly CourseRow[]>();
  readonly showDegreeCourse = input(false);

  protected readonly columns = computed(() => (this.showDegreeCourse() ? 4 : 3));
  protected readonly total = computed(() => this.courses().reduce((sum, c) => sum + c.cfu, 0));
  protected readonly years = computed(() => {
    const byYear = new Map<number, CourseRow[]>();
    for (const course of this.courses()) byYear.set(course.yearOfStudy, [...(byYear.get(course.yearOfStudy) ?? []), course]);
    return [...byYear.entries()]
      .sort(([a], [b]) => a - b)
      .map(([year, courses]) => ({ year, courses, cfu: courses.reduce((sum, c) => sum + c.cfu, 0) }));
  });
}
