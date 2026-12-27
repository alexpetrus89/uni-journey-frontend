import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { safeReturnUrl } from '../../../../core/routing/safe-return-url';
import { passkeysSupported } from '../../../../core/session/passkeys';
import { SessionStore } from '../../../../core/session/session.store';
import { SecondFactorFormComponent } from '../../../../shared/second-factor/second-factor-form.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { PasskeySetupComponent } from '../../components/passkey-setup.component';
import { TotpSetupComponent } from '../../components/totp-setup.component';

/**
 * /second-factor: the second step of an administrator's sign-in. The first time it sets up a
 * passkey or an authenticator app; afterwards it asks for one of them, or for a recovery code. Then the session
 * acts as administrator.
 */
@Component({
  selector: 'app-second-factor',
  imports: [RouterLink, PageHeaderComponent, PasskeySetupComponent, SecondFactorFormComponent, TotpSetupComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './second-factor.page.html',
  styleUrl: './second-factor.page.scss',
})
export class SecondFactorPage {
  protected readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** Where the user was going (set by the guards, the sign-in page and the role choice). */
  readonly returnUrl = input<string>();

  /** Read once: the setup itself proves the factor, but the recovery codes are still to be shown. */
  protected readonly setup = this.session.user()?.secondFactor === 'SETUP_REQUIRED';
  protected readonly passkeys = passkeysSupported();
  protected readonly setupMethod = signal<'PASSKEY' | 'TOTP'>(this.passkeys ? 'PASSKEY' : 'TOTP');
  protected readonly error = signal<string | null>(null);

  /** The factor is set up, which was also its first proof, so the session only has to be read again. */
  protected async enrolled(): Promise<void> {
    await this.session.refresh();
    await this.actAsAdmin();
  }

  /** Whoever comes here wants to act as administrator, also with other roles. */
  protected async actAsAdmin(): Promise<void> {
    this.error.set(null);
    try {
      if (this.session.activeRole() !== 'ROLE_ADMIN') await this.session.setActiveRole('ROLE_ADMIN');
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? this.session.home());
    } catch (err) {
      this.error.set(localErrorMessage(err as ApiError, $localize`The role could not be selected. Try again.`));
    }
  }
}
