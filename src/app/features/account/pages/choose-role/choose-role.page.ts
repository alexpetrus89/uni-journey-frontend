import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';

import { safeReturnUrl } from '../../../../core/routing/safe-return-url';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { AppRole, SECOND_FACTOR_URL, secondFactorFirst } from '../../../../core/session/session.model';
import { SessionStore } from '../../../../core/session/session.store';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { ROLE_CARDS } from '../../models/account.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

/**
 * /choose-role: accounts with several roles pick the one to act with, at every sign-in and
 * whenever they want to switch. ADMIN asks for the second factor first. Each card calls PUT /auth/active-role, then opens that role's home.
 */
@Component({
  selector: 'app-choose-role',
  imports: [PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './choose-role.page.html',
  styleUrl: './choose-role.page.scss',
})
export class ChooseRolePage {
  protected readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** Where the user was going before being asked to choose (set by the guards and the login page). */
  readonly returnUrl = input<string>();

  protected readonly cards = ROLE_CARDS;
  protected readonly choosing = signal<AppRole | null>(null);
  protected readonly error = signal<string | null>(null);

  protected async choose(role: AppRole): Promise<void> {
    if (this.choosing()) return;
    this.error.set(null);
    if (secondFactorFirst(this.session.user(), role)) {
      const returnUrl = safeReturnUrl(this.returnUrl());
      await this.router.navigate([SECOND_FACTOR_URL], { queryParams: returnUrl ? { returnUrl } : {} });
      return;
    }
    this.choosing.set(role);
    try {
      await this.session.setActiveRole(role);
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? this.session.home());
    } catch (err) {
      this.error.set(localErrorMessage(err as ApiError, $localize`The role could not be selected. Try again.`));
    } finally {
      this.choosing.set(null);
    }
  }
}
