import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { SessionStore } from '../../../../core/session/session.store';
import { greeting } from '../../../../shared/greeting';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { TeachingService } from '../../services/teaching.service';
import { AppealLabelPipe } from '../../../examinations/pipes/appeal-label.pipe';

/** Where the professor lands after signing in: what's coming up, what to grade, the courses taught. */
@Component({
  selector: 'app-professor-home',
  imports: [AppealLabelPipe, RouterLink, PageHeaderComponent, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './professor-home.page.html',
})
export class ProfessorHomePage {
  private readonly teaching = inject(TeachingService);
  protected readonly session = inject(SessionStore);
  protected readonly greeting = greeting();

  protected readonly courses = rxResource({ stream: () => this.teaching.getCourses() });
  /** Only the totals of the backend's filtered pages are needed. */
  protected readonly upcoming = rxResource({ stream: () => this.teaching.getAppeals('UPCOMING', 0, 5) });
  protected readonly toGrade = rxResource({ stream: () => this.teaching.getAppeals('TO_GRADE', 0, 1).pipe(map((p) => p.page.totalElements)) });
  protected readonly upcomingItems = computed(() => valueOf(this.upcoming)?.items ?? []);
  protected readonly upcomingCount = computed(() => valueOf(this.upcoming)?.page.totalElements);
  protected readonly toGradeCount = computed(() => valueOf(this.toGrade));
  protected readonly courseItems = computed(() => valueOf(this.courses));
}
