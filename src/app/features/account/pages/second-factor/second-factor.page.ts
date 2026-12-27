import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { safeReturnUrl } from '../../../../core/routing/safe-return-url';
import { SecondFactorRequest } from '../../../../core/session/session.model';
import { SessionStore } from '../../../../core/session/session.store';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { TotpSetupComponent } from '../../components/totp-setup.component';

/**
 * /second-factor: the second step of an administrator's sign-in. The first time it connects an
 * authenticator app; afterwards it asks for the app's code, or for a recovery code. Then the session
 * acts as administrator.
 */
@Component({
  selector: 'app-second-factor',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, TotpSetupComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './second-factor.page.html',
  styleUrl: './second-factor.page.scss',
})
export class SecondFactorPage {
  protected readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** Where the user was going (set by the guards, the sign-in page and the role choice). */
  readonly returnUrl = input<string>();

  /** Read once: confirming the app proves the factor, but the recovery codes are still to be shown. */
  protected readonly setup = this.session.user()?.secondFactor === 'SETUP_REQUIRED';
  protected readonly method = signal<SecondFactorRequest['method']>('TOTP');
  protected readonly recovery = computed(() => this.method() === 'RECOVERY_CODE');
  protected readonly form = inject(NonNullableFormBuilder).group({ code: ['', Validators.required] });
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected switchMethod(): void {
    this.method.update((m) => (m === 'TOTP' ? 'RECOVERY_CODE' : 'TOTP'));
    this.form.reset();
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    const code = this.form.getRawValue().code.replace(/\s/g, '');
    if (!code) {
      this.error.set($localize`Type the code.`);
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    try {
      await this.session.proveSecondFactor({ method: this.method(), code });
      await this.actAsAdmin();
    } catch (err) {
      this.form.reset();
      this.error.set(localErrorMessage(err as ApiError, $localize`The code could not be checked. Try again.`));
    } finally {
      this.submitting.set(false);
    }
  }

  /** The app is connected: its first code was the proof, so the session only has to be read again. */
  protected async enrolled(): Promise<void> {
    await this.session.refresh();
    await this.actAsAdmin();
  }

  /** Whoever comes here wants to act as administrator, also with other roles. */
  private async actAsAdmin(): Promise<void> {
    if (this.session.activeRole() !== 'ROLE_ADMIN') await this.session.setActiveRole('ROLE_ADMIN');
    await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? this.session.home());
  }
}
