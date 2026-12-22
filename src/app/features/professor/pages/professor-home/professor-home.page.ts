import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { valueOf } from '../../../../shared/resource';
import { DateTileComponent } from '../../../../shared/ui/date-tile.component';
import { DaysLeftComponent } from '../../../../shared/ui/days-left.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { greetingByName } from '../../../account/greeting-by-name';
import { coursesByDegree, teachingLabel } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/** Where the professor lands after signing in: what's coming up, what to grade, the courses taught. */
@Component({
  selector: 'app-professor-home',
  imports: [AppealLabelPipe, RouterLink, PageHeaderComponent, LoadingComponent, DateTileComponent, DaysLeftComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './professor-home.page.html',
  styleUrl: './professor-home.page.scss',
})
export class ProfessorHomePage {
  private readonly teaching = inject(TeachingService);
  protected readonly title = greetingByName();
  protected readonly label = teachingLabel;

  protected readonly courses = rxResource({ stream: () => this.teaching.getCourses() });
  /** Only the totals of the backend's filtered pages are needed. */
  protected readonly upcoming = rxResource({ stream: () => this.teaching.getAppeals('UPCOMING', 0, 5) });
  protected readonly toGrade = rxResource({ stream: () => this.teaching.getAppeals('TO_GRADE', 0, 1).pipe(map((p) => p.page.totalElements)) });
  protected readonly upcomingItems = computed(() => valueOf(this.upcoming)?.items ?? []);
  protected readonly upcomingCount = computed(() => valueOf(this.upcoming)?.page.totalElements);
  protected readonly toGradeCount = computed(() => valueOf(this.toGrade));
  protected readonly courseItems = computed(() => valueOf(this.courses));
  protected readonly coursesByDegree = computed(() => coursesByDegree(this.courseItems() ?? []));
  /** A short list is shown whole; a long one starts closed, one line per degree course. */
  protected readonly fewCourses = computed(() => (this.courseItems()?.length ?? 0) <= 8);
}
