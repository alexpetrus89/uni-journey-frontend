import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

import { NotificationStore } from '../../core/notifications/notification.store';
import { ErrorService } from '../../core/services/error/error.service';
import { ThemeService } from '../../core/services/theme/theme.service';
import { SessionStore } from '../../core/session/session.store';
import { ToastService } from '../../shared/services/toast.service';
import { ToastContainerComponent } from '../../shared/toast-container/toast-container.component';
import { BrandComponent } from '../brand/brand.component';
import { NotificationsMenuComponent } from './notifications-menu.component';
import { NAV_BY_ROLE, ROLE_LABEL } from './nav';

/**
 * The only layout. Signed-in users get the sidebar of their role, the notifications and the
 * account menu; visitors get a simple top bar. Every page renders inside the same frame.
 */
@Component({
  selector: 'app-shell',
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, BrandComponent, NotificationsMenuComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly session = inject(SessionStore);
  protected readonly theme = inject(ThemeService);
  protected readonly errors = inject(ErrorService);
  private readonly notifications = inject(NotificationStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly nav = computed(() => {
    const role = this.session.role();
    return role ? NAV_BY_ROLE[role] : [];
  });
  protected readonly roleLabel = computed(() => {
    const role = this.session.role();
    return role ? ROLE_LABEL[role] : '';
  });

  constructor() {
    const destroyRef = inject(DestroyRef);

    // live notifications only while signed in
    effect(() => (this.session.isAuthenticated() ? this.notifications.connect() : this.notifications.disconnect()));
    const stop = this.notifications.onReceive((n) => this.toast.info(n.message));
    destroyRef.onDestroy(stop);

    // close the mobile menu after navigating
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.menuOpen.set(false));
  }

  protected async logout(): Promise<void> {
    await this.session.logout();
    await this.router.navigateByUrl('/home');
  }
}
