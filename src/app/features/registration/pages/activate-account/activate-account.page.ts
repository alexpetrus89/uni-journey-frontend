import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { RegistrationResponse } from '../../../../core/models/registration/registration-response.model';
import { PasswordRulesComponent } from '../../../../shared/password-rules/password-rules.component';
import { oneTimeCode } from '../../../../core/routing/one-time-link';
import { RegistrationStepsComponent } from '../../components/registration-steps.component';
import { RegistrationService } from '../../services/registration.service';
import { localErrorMessage, refusedPassword } from '../../../../core/models/error/error-messages';

/** Second step of the registration: from the e-mail link the user chooses a password and the account is created. */
@Component({
  selector: 'app-activate-account',
  imports: [ReactiveFormsModule, RouterLink, PasswordRulesComponent, RegistrationStepsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './activate-account.page.html',
  styleUrl: '../../../auth-shared/auth-card.scss',
})
export class ActivateAccountPage {
  private readonly registration = inject(RegistrationService);

  /** From the e-mail link: /activate-account#token=… */
  readonly token = oneTimeCode('token');

  protected readonly form = inject(NonNullableFormBuilder).group({
    password: ['', Validators.required],
    confirm: ['', Validators.required],
  });
  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly password = computed(() => this.value().password ?? '');
  protected readonly mismatch = computed(() => !!this.value().confirm && this.value().confirm !== this.value().password);

  protected readonly submitting = signal(false);
  protected readonly created = signal<RegistrationResponse | null>(null);
  protected readonly error = signal<string | null>(null);

  protected submit(rulesOk: boolean): void {
    const token = this.token();
    if (!token || this.form.invalid || !rulesOk || this.mismatch()) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    const { password, confirm } = this.form.getRawValue();
    this.registration.activate({ token, password, confirm }).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.created.set(created);
      },
      error: (err: ApiError) => {
        this.submitting.set(false);
        // a 503 is already on the global banner: no second message here
        this.error.set(refusedPassword(err) ?? localErrorMessage(err, $localize`The link is invalid or has expired. Register again.`));
      },
    });
  }
}
