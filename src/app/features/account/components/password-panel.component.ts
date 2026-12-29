import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage, refusedPassword } from '../../../core/models/error/error-messages';
import { SessionStore } from '../../../core/session/session.store';
import { PasswordRulesComponent } from '../../../shared/password-rules/password-rules.component';
import { ToastService } from '../../../shared/services/toast.service';
import { MyAccountService } from '../services/my-account.service';

/**
 * "My account": the holder replaces the password they know. Every session of the account ends, this one
 * included, so the page to go to is the sign-in.
 */
@Component({
  selector: 'app-password-panel',
  imports: [ReactiveFormsModule, RouterLink, PasswordRulesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel stack" aria-labelledby="password-title">
      <h2 i18n id="password-title" class="flush">Password</h2>
      @if (!open()) {
        <div><button i18n class="btn" type="button" (click)="open.set(true)">Change the password</button></div>
      } @else {
        <form class="stack" [formGroup]="form" (ngSubmit)="submit(rules.valid())" novalidate>
          <div class="field">
            <label i18n for="current-password">Current password</label>
            <input id="current-password" type="password" formControlName="current" autocomplete="current-password" required />
            <span i18n class="field__hint">You sign in with Google or GitHub, or don't remember it? <a routerLink="/forgot-password">Choose one from an e-mail link</a>.</span>
          </div>
          <div class="field">
            <label i18n for="new-password">New password</label>
            <input id="new-password" type="password" formControlName="password" autocomplete="new-password" aria-describedby="new-password-rules" required />
            <app-password-rules #rules id="new-password-rules" [value]="value().password ?? ''" />
          </div>
          <div class="field">
            <label i18n for="repeat-password">Repeat the new password</label>
            <input id="repeat-password" type="password" formControlName="confirm" autocomplete="new-password" required />
            @if (mismatch()) { <span i18n class="field__error">The two passwords are different.</span> }
          </div>
          @if (error(); as error) {
            <div class="alert alert--danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ error }}</div>
          }
          <p i18n class="muted small">Once it is saved, you'll have to sign in again on every device.</p>
          <div class="form-actions">
            <button class="btn btn--primary" type="submit" [disabled]="saving()">
              @if (saving()) {<ng-container i18n>Saving…</ng-container>} @else {<ng-container i18n>Save new password</ng-container>}
            </button>
            <button i18n class="btn btn--ghost" type="button" [disabled]="saving()" (click)="close()">Cancel</button>
          </div>
        </form>
      }
    </section>
  `,
})
export class PasswordPanelComponent {
  private readonly accounts = inject(MyAccountService);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    current: ['', Validators.required],
    password: ['', Validators.required],
    confirm: ['', Validators.required],
  });
  protected readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly mismatch = computed(() => !!this.value().confirm && this.value().confirm !== this.value().password);

  protected readonly open = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected close(): void {
    this.form.reset();
    this.error.set(null);
    this.open.set(false);
  }

  protected submit(rulesOk: boolean): void {
    if (this.form.invalid || !rulesOk || this.mismatch()) {
      this.form.markAllAsTouched();
      return;
    }
    const { current, password } = this.form.getRawValue();
    this.error.set(null);
    this.saving.set(true);
    this.accounts.changePassword(current, password).subscribe({
      next: () => {
        this.session.clear();
        this.toast.success($localize`Password changed. Sign in with the new one.`);
        void this.router.navigateByUrl('/login');
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(refusedPassword(err) ?? localErrorMessage(err, $localize`The password could not be changed.`));
      },
    });
  }
}
