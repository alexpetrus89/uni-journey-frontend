import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../core/models/error/api-error.model';
import { localErrorMessage } from '../../core/models/error/error-messages';
import { SecondFactorRequest } from '../../core/session/session.model';
import { SessionStore } from '../../core/session/session.store';

/** Asks for the authenticator app's code, or a recovery code, and proves it to the backend. */
@Component({
  selector: 'app-second-factor-form',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './second-factor-form.component.html',
  styles: `
    .otp { max-width: 12rem; font-size: var(--text-lg); font-variant-numeric: tabular-nums; letter-spacing: 0.15em; }
    .recovery { max-width: 22rem; }
  `,
})
export class SecondFactorFormComponent {
  private readonly session = inject(SessionStore);

  /** The backend accepted the code. */
  readonly proved = output<void>();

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
      this.proved.emit();
    } catch (err) {
      this.form.reset();
      this.error.set(localErrorMessage(err as ApiError, $localize`The code could not be checked. Try again.`));
    } finally {
      this.submitting.set(false);
    }
  }
}
