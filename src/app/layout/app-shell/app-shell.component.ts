import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, LOCALE_ID, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, NavigationStart, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

import { ApiError } from '../../core/models/error/api-error.model';
import { NotificationStore } from '../../core/notifications/notification.store';
import { ErrorService } from '../../core/services/error/error.service';
import { ThemeService } from '../../core/services/theme/theme.service';
import { AppRole, SECOND_FACTOR_URL, secondFactorFirst } from '../../core/session/session.model';
import { AdminAccessStore } from '../../core/session/admin-access.store';
import { ProfessorDutiesStore } from '../../core/session/professor-duties.store';
import { SessionStore } from '../../core/session/session.store';
import { SessionSync } from '../../core/session/session-sync.service';
import { ToastService } from '../../shared/services/toast.service';
import { ToastContainerComponent } from '../../shared/toast-container/toast-container.component';
import { BrandComponent } from '../brand/brand.component';
import { NoticesComponent } from '../notices/notices.component';
import { UniversityFooterComponent } from '../university-footer/university-footer.component';
import { NotificationsMenuComponent } from './notifications-menu.component';
import { NAV_BY_ROLE, ROLE_LABEL, visibleNav } from './nav';
import { localErrorMessage } from '../../core/models/error/error-messages';

/**
 * The only layout. Signed-in users get the sidebar of their role, the notifications and the
 * account menu; visitors get a simple top bar. Every page renders inside the same frame.
 */
@Component({
  selector: 'app-shell',
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, BrandComponent, NotificationsMenuComponent, NoticesComponent, UniversityFooterComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.scss',
})
export class AppShellComponent {
  protected readonly session = inject(SessionStore);
  protected readonly theme = inject(ThemeService);
  protected readonly themeLabel = computed(() =>
    this.theme.theme() === 'dark' ? $localize`Switch to light theme` : $localize`Switch to dark theme`);
  /** The other UI language: Italian is served at "/", English at "/en/" (see angular.json i18n). */
  protected readonly otherLanguage = inject(LOCALE_ID).startsWith('it')
    ? { lang: 'en', name: 'English', base: '/en' }
    : { lang: 'it', name: 'Italiano', base: '' };
  protected readonly errors = inject(ErrorService);
  private readonly notifications = inject(NotificationStore);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly switching = signal(false);
  protected readonly roleLabels = ROLE_LABEL;
  private readonly adminAccess = inject(AdminAccessStore);
  private readonly duties = inject(ProfessorDutiesStore);
  protected readonly nav = computed(() => {
    const role = this.session.activeRole();
    if (!role) return [];
    this.adminAccess.access(); // recompute when the admin's access arrives
    return visibleNav(NAV_BY_ROLE[role], (r) => this.adminAccess.can(r), (duty) => this.duties.holds(duty));
  });
  protected readonly roleLabel = computed(() => {
    const role = this.session.activeRole();
    return role ? ROLE_LABEL[role] : $localize`No role chosen`;
  });
  /** The account's other roles, offered by "Switch role". */
  protected readonly otherRoles = computed(() => this.session.roles().filter((r) => r !== this.session.activeRole()));
  protected readonly canBecomeStudent = computed(() => !this.session.roles().includes('ROLE_STUDENT'));
  protected readonly canBecomeProfessor = computed(() => !this.session.roles().includes('ROLE_PROFESSOR'));

  constructor() {
    const destroyRef = inject(DestroyRef);
    inject(SessionSync).start();

    // live notifications only while signed in and acting with a role
    effect(() => (this.session.activeRole() ? this.notifications.connect() : this.notifications.disconnect()));
    const stop = this.notifications.onReceive((n) => this.toast.info(n.message));
    destroyRef.onDestroy(stop);

    // close the mobile menu after navigating
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.menuOpen.set(false));

    // a new page starts without the previous page's error; errors of the new page (raised
    // while it loads, i.e. after this event) stay on the banner
    this.router.events
      .pipe(filter((e) => e instanceof NavigationStart), takeUntilDestroyed())
      .subscribe(() => this.errors.clear());
  }

  /** PUT /auth/active-role, then the home of the new role. ADMIN asks for the second factor first. */
  protected async switchTo(role: AppRole): Promise<void> {
    if (this.switching()) return;
    if (secondFactorFirst(this.session.user(), role)) {
      await this.router.navigateByUrl(SECOND_FACTOR_URL);
      return;
    }
    this.switching.set(true);
    try {
      await this.session.setActiveRole(role);
      await this.router.navigateByUrl(this.session.home());
      this.toast.success($localize`You are now acting as ${ROLE_LABEL[role].toLowerCase()}.`);
    } catch (err) {
      this.toast.error(localErrorMessage(err as ApiError, $localize`The role could not be switched.`));
    } finally {
      this.switching.set(false);
    }
  }

  protected async logout(): Promise<void> {
    try {
      await this.session.logout();
    } catch {
      this.toast.error($localize`You could not be signed out: your session may still be open. Try again.`);
      return;
    }
    await this.router.navigateByUrl('/home');
  }

  /** Full reload into the other locale build, keeping the current route (the session cookie is shared). */
  protected switchLanguage(event: Event): void {
    event.preventDefault();
    window.location.assign(this.otherLanguage.base + this.router.url);
  }
}
