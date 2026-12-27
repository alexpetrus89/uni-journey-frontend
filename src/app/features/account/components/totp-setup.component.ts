import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { valueOf } from '../../../shared/resource';
import { SecondFactorService } from '../../../shared/second-factor/second-factor.service';
import { LoadingComponent } from '../../../shared/ui/loading.component';
import { RecoveryCodesComponent } from './recovery-codes.component';

/** Connects an authenticator app: QR code (or key), its first code, then the recovery codes. */
@Component({
  selector: 'app-totp-setup',
  imports: [ReactiveFormsModule, LoadingComponent, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (codes(); as list) {
      <app-recovery-codes [codes]="list" (done)="done.emit()" />
    } @else if (startError(); as message) {
      <div class="alert alert--danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ message }}</div>
    } @else if (setup(); as s) {
      <ol class="steps">
        <li>
          <strong i18n>Scan the QR code</strong>
          <p i18n class="muted">Use an authenticator app on your phone: Google Authenticator, Microsoft Authenticator, Aegis, or your password manager.</p>
          <img class="qr" [src]="s.qrCode" i18n-alt alt="QR code for the authenticator app" width="200" height="200" />
          <details>
            <summary i18n>I can't scan it</summary>
            <p><ng-container i18n>Type this key in the app (time-based, 6 digits):</ng-container> <span class="code key">{{ groupedSecret() }}</span></p>
          </details>
        </li>
        <li>
          <strong i18n>Type the code shown by the app</strong>
          <form class="stack" [formGroup]="form" (ngSubmit)="confirm()" novalidate>
            <div class="field">
              <label i18n for="totp-code">6-digit code</label>
              <input id="totp-code" class="otp" formControlName="code" autocomplete="one-time-code" inputmode="numeric" maxlength="7"
                     [attr.aria-invalid]="!!error()" [attr.aria-describedby]="error() ? 'totp-error' : null" />
              @if (error(); as e) { <span class="field__error" id="totp-error" role="alert">{{ e }}</span> }
            </div>
            <div>
              <button class="btn btn--primary" type="submit" [disabled]="confirming()">
                @if (confirming()) {<ng-container i18n>Checking…</ng-container>} @else {<ng-container i18n>Confirm</ng-container>}
              </button>
            </div>
          </form>
        </li>
      </ol>
    } @else {
      <ui-loading [rows]="4" />
    }
  `,
  styles: `
    .steps { margin: 0; padding-left: var(--space-5); display: grid; gap: var(--space-5); }
    .steps p { margin: var(--space-1) 0 var(--space-3); }
    .steps form { margin-top: var(--space-3); }
    /* always dark on white: many apps cannot read an inverted QR code */
    .qr { display: block; padding: var(--space-2); background: #fff; border-radius: var(--radius-md); }
    .key { display: block; margin-top: var(--space-1); overflow-wrap: anywhere; }
    .otp { max-width: 12rem; }
    details { margin-top: var(--space-3); }
    summary { cursor: pointer; }
  `,
})
export class TotpSetupComponent {
  private readonly service = inject(SecondFactorService);

  /** The app is connected and the recovery codes are saved. */
  readonly done = output<void>();

  private readonly started = rxResource({ stream: () => this.service.startTotp() });
  protected readonly setup = computed(() => valueOf(this.started));
  protected readonly startError = computed(() => {
    const error = this.started.error();
    // rxResource wraps what is not an Error: the ApiError is the cause
    const api = (error?.cause ?? error) as ApiError | undefined;
    return error ? localErrorMessage(api, $localize`The setup could not start. Reload the page and try again.`) : null;
  });
  protected readonly groupedSecret = computed(() => this.setup()?.secret.replace(/(.{4})(?=.)/g, '$1 ') ?? '');

  protected readonly form = inject(NonNullableFormBuilder).group({ code: ['', [Validators.required, Validators.pattern(/^\s*\d{3}\s?\d{3}\s*$/)]] });
  protected readonly confirming = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly codes = signal<readonly string[] | null>(null);

  protected confirm(): void {
    if (this.confirming()) return;
    if (this.form.invalid) {
      this.error.set($localize`Type the 6 digits shown by the app.`);
      return;
    }
    this.error.set(null);
    this.confirming.set(true);
    this.service.confirmTotp(this.form.getRawValue().code.replace(/\s/g, '')).subscribe({
      next: ({ recoveryCodes }) => {
        this.confirming.set(false);
        this.codes.set(recoveryCodes);
      },
      error: (err: ApiError) => {
        this.confirming.set(false);
        this.error.set(localErrorMessage(err, $localize`The code could not be checked. Try again.`, {
          SECOND_FACTOR_INVALID: $localize`The code is not correct. Check that the phone's clock is set automatically, then type the current code.`,
        }));
      },
    });
  }
}
