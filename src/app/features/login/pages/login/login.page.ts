import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { API } from '../../../../core/config/api-endpoints';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { SessionStore } from '../../../../core/session/session.store';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  INVALID_CREDENTIALS: 'The username or password is not correct.',
  ACCOUNT_LOCKED: 'This account is locked after too many failed attempts. Reset your password to unlock it.',
  TOO_MANY_REQUESTS: 'Too many attempts from this device. Wait a few minutes and try again.',
  CSRF_TOKEN_INVALID: 'The page expired. Reload it and sign in again.',
  SERVICE_UNAVAILABLE: 'Sign-in is temporarily unavailable. Try again in a few minutes.',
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
  protected readonly providers = API.auth;

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    try {
      await this.session.login(this.form.getRawValue());
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? this.session.home());
    } catch (err) {
      this.submitting.set(false);
      this.error.set(MESSAGES[(err as ApiError)?.code] ?? 'Sign-in failed. Try again.');
    }
  }
}

/** Only paths inside the app: never a full URL or a protocol-relative one (open redirect). */
function safeReturnUrl(url: string | undefined): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') ? url : null;
}
