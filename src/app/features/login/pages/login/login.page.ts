import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { API } from '../../../../core/config/api-endpoints';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { safeReturnUrl } from '../../../../core/routing/safe-return-url';
import { CHOOSE_ROLE_URL, needsRoleChoice, needsSecondFactor, SECOND_FACTOR_URL } from '../../../../core/session/session.model';
import { SessionStore } from '../../../../core/session/session.store';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  // the same words whether or not the sign-in is slowed down: the page must not tell
  INVALID_CREDENTIALS: $localize`The username or password is not correct. After several wrong attempts, wait a few minutes or use "Forgot password".`,
  TOO_MANY_REQUESTS: $localize`Too many attempts from this device. Wait a few minutes and try again.`,
  CSRF_TOKEN_INVALID: $localize`The page expired. Reload it and sign in again.`,
  SERVICE_UNAVAILABLE: $localize`Sign-in is temporarily unavailable. Try again in a few minutes.`,
};

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  /** Set by the guards (?returnUrl=…): where the user was going before signing in. */
  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Right password, but expired: the page offers the reset instead of a plain error. */
  protected readonly passwordExpired = signal(false);
  protected readonly providers = API.auth;

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.passwordExpired.set(false);
    this.submitting.set(true);
    try {
      const user = await this.session.login(this.form.getRawValue());
      const returnUrl = safeReturnUrl(this.returnUrl());
      if (needsSecondFactor(user)) {
        await this.router.navigate([SECOND_FACTOR_URL], { queryParams: returnUrl ? { returnUrl } : {} });
      } else if (needsRoleChoice(user)) {
        // several roles: the user picks one at every sign-in, then goes on to returnUrl if any
        await this.router.navigate([CHOOSE_ROLE_URL], { queryParams: returnUrl ? { returnUrl } : {} });
      } else {
        await this.router.navigateByUrl(returnUrl ?? this.session.home());
      }
    } catch (err) {
      this.submitting.set(false);
      if ((err as ApiError)?.code === 'PASSWORD_EXPIRED') {
        this.passwordExpired.set(true);
        return;
      }
      this.error.set(MESSAGES[(err as ApiError)?.code] ?? $localize`Sign-in failed. Try again.`);
    }
  }
}
