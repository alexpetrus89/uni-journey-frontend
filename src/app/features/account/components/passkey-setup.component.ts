import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { SecondFactorService } from '../../../shared/second-factor/second-factor.service';
import { RecoveryCodesComponent } from './recovery-codes.component';

/** Creates a passkey on this device, or on the one the browser offers; then the recovery codes, if they are new. */
@Component({
  selector: 'app-passkey-setup',
  imports: [ReactiveFormsModule, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (codes(); as list) {
      <app-recovery-codes [codes]="list" (done)="done.emit()" />
    } @else {
      <form class="stack" [formGroup]="form" (ngSubmit)="create()" novalidate>
        <div class="field">
          <label i18n for="passkey-label">Name of the passkey</label>
          <input id="passkey-label" formControlName="label" maxlength="60" autocomplete="off"
                 [attr.aria-invalid]="!!error()" [attr.aria-describedby]="error() ? 'passkey-error' : 'passkey-hint'" />
          @if (error(); as e) { <span class="field__error" id="passkey-error" role="alert">{{ e }}</span> }
          @else { <span i18n class="field__hint" id="passkey-hint">To recognize it in the list, for example "Office laptop".</span> }
        </div>
        <div class="cluster">
          <button class="btn btn--primary" type="submit" [disabled]="creating()">
            @if (creating()) {<ng-container i18n>Follow the browser…</ng-container>} @else {<ng-container i18n>Create the passkey</ng-container>}
          </button>
          <ng-content />
        </div>
      </form>
    }
  `,
  styles: `input { max-width: 22rem; }`,
})
export class PasskeySetupComponent {
  private readonly service = inject(SecondFactorService);

  /** The passkey is registered, and the recovery codes, if any, are saved. */
  readonly done = output<void>();

  protected readonly form = inject(NonNullableFormBuilder).group({ label: [deviceName(), [Validators.required, Validators.pattern(/\S/)]] });
  protected readonly creating = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly codes = signal<readonly string[] | null>(null);

  protected create(): void {
    if (this.creating()) return;
    if (this.form.invalid) {
      this.error.set($localize`Give the passkey a name.`);
      return;
    }
    this.error.set(null);
    this.creating.set(true);
    this.service.addPasskey(this.form.getRawValue().label.trim()).subscribe({
      next: ({ recoveryCodes }) => {
        this.creating.set(false);
        if (recoveryCodes.length > 0) this.codes.set(recoveryCodes);
        else this.done.emit();
      },
      error: (err: unknown) => {
        this.creating.set(false);
        this.error.set(creationError(err));
      },
    });
  }
}

function creationError(err: unknown): string | null {
  if (err instanceof DOMException) {
    return err.name === 'InvalidStateError'
      ? $localize`This device already has a passkey for your account.`
      : $localize`The passkey was not created. Try again.`;
  }
  return localErrorMessage(err as ApiError, $localize`The passkey could not be registered. Try again.`, {
    SECOND_FACTOR_INVALID: $localize`The passkey was not accepted. Try again.`,
  });
}

/** Only a suggestion: the user can write another name. */
function deviceName(): string {
  const names: readonly [RegExp, string][] = [[/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac/, 'Mac'], [/Linux/, 'Linux']];
  return names.find(([pattern]) => pattern.test(navigator.userAgent))?.[1] ?? '';
}
