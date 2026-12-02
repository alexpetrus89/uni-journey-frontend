import { Component, inject, OnDestroy, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';

import { AuthService } from '../../../../core/services/auth/auth.service';
import { ToastService } from '../../../../shared/services/toast.service';
import { UserNotification } from '../../../user/models/notification.model';
import { NotificationService } from '../../../user/services/notification.service';
import { TeachingCourse } from '../../models/teaching.model';
import { TeachingService } from '../../services/teaching.service';

@Component({
    selector: 'app-professor-home',
    templateUrl: './professor-home.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule]
})
export class ProfessorHomePage implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly teaching = inject(TeachingService);
  private readonly notificationService = inject(NotificationService);
  private readonly toast = inject(ToastService);

  readonly username = signal('Professor');
  readonly courses = signal<TeachingCourse[]>([]);
  /** Counters come from the backend's paged, filtered lists (only the totals are needed). */
  readonly upcomingCount = signal(0);
  readonly toGradeCount = signal(0);
  readonly notifications = signal<UserNotification[]>([]);
  readonly greeting = greetingFor(new Date().getHours());

  ngOnInit(): void {
    this.authService.getUserProfile().subscribe(p => p?.username && this.username.set(p.username));
    this.teaching.getCourses().subscribe({ next: c => this.courses.set(c), error: () => this.courses.set([]) });
    this.teaching.getAppeals('UPCOMING', 0, 1).subscribe({ next: p => this.upcomingCount.set(p.page.totalElements) });
    this.teaching.getAppeals('TO_GRADE', 0, 1).subscribe({ next: p => this.toGradeCount.set(p.page.totalElements) });
    this.notificationService.getAll().subscribe({
      next: list => this.notifications.set(list),
      error: () => this.notifications.set([]),
    });
    this.notificationService.connectWebSocket(n => {
      this.notifications.update(list => [n, ...list]);
      this.toast.show('🔔 New notification received!', 'info');
    });
  }

  ngOnDestroy(): void {
    this.notificationService.disconnectWebSocket();
  }

  markAsRead(n: UserNotification): void {
    this.notificationService.markAsRead(n.id).subscribe({
      next: () => this.notifications.update(list => list.filter(x => x.id !== n.id)),
    });
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => (globalThis.location.href = '/home'),
      error: () => (globalThis.location.href = '/home'),
    });
  }
}

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
