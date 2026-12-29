import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { oneTimeCode } from '../../../../core/routing/one-time-link';
import { PasswordService } from '../../../../core/services/password/password.service';
import { PasswordRulesComponent } from '../../../../shared/password-rules/password-rules.component';
import { localErrorMessage, refusedPassword } from '../../../../core/models/error/error-messages';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, PasswordRulesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './reset-password.page.html',
  styleUrl: '../../../auth-shared/auth-card.scss',
})
export class ResetPasswordPage {
  private readonly passwords = inject(PasswordService);

  /** From the e-mail link: /reset-password#token=… */
  readonly token = oneTimeCode('token');
  /** ?setup=1: first password of an account created by an administrator (same token, same API). */
  readonly setup = input<string | undefined>();
  protected readonly firstPassword = computed(() => this.setup() === '1');

  protected readonly form = inject(NonNullableFormBuilder).group({
    password: ['', Validators.required],
    confirm: ['', Validators.required],
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly password = computed(() => this.value().password ?? '');
  protected readonly mismatch = computed(() => !!this.value().confirm && this.value().confirm !== this.value().password);

  protected readonly submitting = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(rulesOk: boolean): void {
    const token = this.token();
    if (!token || this.form.invalid || !rulesOk || this.mismatch()) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    this.passwords.resetPassword(token, this.form.getRawValue().password).subscribe({
      next: () => this.done.set(true),
      error: (err: ApiError) => {
        this.submitting.set(false);
        this.error.set(
          err?.code === 'PASSWORD_REUSED'
            ? $localize`You used this password recently. Choose a different one.`
            : (refusedPassword(err) ?? localErrorMessage(err, this.firstPassword()
                ? $localize`The link is invalid or has expired. Use "Forgot password" to get a new one.`
                : $localize`The link is invalid or has expired. Request a new one.`)),
        );
      },
    });
  }
}
