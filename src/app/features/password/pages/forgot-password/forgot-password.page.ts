import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { PasswordService } from '../../../../core/services/password/password.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.page.html',
  styleUrl: '../../../auth-shared/auth-card.scss',
})
export class ForgotPasswordPage {
  private readonly passwords = inject(PasswordService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
  });
  protected readonly submitting = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    this.passwords.requestReset(this.form.getRawValue().email).subscribe({
      // same answer whether or not the account exists
      next: () => this.sent.set(true),
      error: (err: ApiError) => {
        this.submitting.set(false);
        this.error.set(localErrorMessage(err, $localize`The e-mail could not be sent. Try again.`));
      },
    });
  }
}
