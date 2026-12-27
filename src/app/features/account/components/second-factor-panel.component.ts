import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { valueOf } from '../../../shared/resource';
import { passkeysSupported } from '../../../core/session/passkeys';
import { Passkey } from '../../../shared/second-factor/second-factor.model';
import { SecondFactorService } from '../../../shared/second-factor/second-factor.service';
import { ToastService } from '../../../shared/services/toast.service';
import { ConfirmService } from '../../../shared/ui/confirm.service';
import { LoadingComponent } from '../../../shared/ui/loading.component';
import { PasskeySetupComponent } from './passkey-setup.component';
import { RecoveryCodesComponent } from './recovery-codes.component';
import { TotpSetupComponent } from './totp-setup.component';

/** Below this the panel suggests new recovery codes. */
const FEW_CODES = 3;

/** "My account" of an administrator: the passkeys, the authenticator app and the recovery codes left. */
@Component({
  selector: 'app-second-factor-panel',
  imports: [DatePipe, RouterLink, LoadingComponent, PasskeySetupComponent, RecoveryCodesComponent, TotpSetupComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel stack" aria-labelledby="mfa-title">
      <h2 i18n id="mfa-title" class="flush">Two-step verification</h2>
      @if (newCodes(); as codes) {
        <app-recovery-codes [codes]="codes" (done)="finished()" />
      } @else if (changingApp()) {
        <app-totp-setup (done)="finished()" />
        <div><button i18n class="btn btn--ghost" type="button" (click)="changingApp.set(false)">Cancel</button></div>
      } @else if (addingPasskey()) {
        <app-passkey-setup (done)="finished()">
          <button i18n class="btn btn--ghost" type="button" (click)="addingPasskey.set(false)">Cancel</button>
        </app-passkey-setup>
      } @else if (status(); as s) {
        @if (s.state === 'PROVED') {
          <ul class="factors">
            @for (passkey of s.passkeys; track passkey.id) {
              <li>
                <i class="fa-solid fa-fingerprint" aria-hidden="true"></i>
                <div>
                  <strong>{{ passkey.label }}</strong><span i18n class="kind muted">passkey</span>
                  <p class="flush muted small">
                    @if (passkey.lastUsedAt) {<ng-container i18n>Last used on {{ passkey.lastUsedAt | date: 'longDate' }}.</ng-container>}
                    @else {<ng-container i18n>Created on {{ passkey.createdAt | date: 'longDate' }}.</ng-container>}
                    @if (passkey.synced) {<ng-container i18n>Your password manager can copy it to your other devices.</ng-container>}
                  </p>
                </div>
                @if (severalFactors()) {
                  <button class="btn btn--ghost btn--sm" type="button" [disabled]="busy()" (click)="removePasskey(passkey)"
                          i18n-ariaLabel ariaLabel="Remove the passkey {{ passkey.label }}"><ng-container i18n>Remove</ng-container></button>
                }
              </li>
            }
            @if (s.totpEnabledAt) {
              <li>
                <i class="fa-solid fa-mobile-screen" aria-hidden="true"></i>
                <div>
                  <strong i18n>Authenticator app</strong>
                  <p i18n class="flush muted small">Connected on {{ s.totpEnabledAt | date: 'longDate' }}.</p>
                </div>
                @if (severalFactors()) {
                  <button class="btn btn--ghost btn--sm" type="button" [disabled]="busy()" (click)="removeApp()"
                          i18n-aria-label aria-label="Remove the authenticator app"><ng-container i18n>Remove</ng-container></button>
                }
              </li>
            }
          </ul>
          <p class="flush" [class.few]="few()" i18n>Recovery codes left: {{ s.recoveryCodesLeft }}.</p>
          <div class="cluster">
            @if (canAddPasskey) { <button i18n class="btn" type="button" (click)="addingPasskey.set(true)">Add a passkey</button> }
            <button class="btn" type="button" (click)="changingApp.set(true)">
              @if (s.totpEnabledAt) {<ng-container i18n>Change phone or app</ng-container>} @else {<ng-container i18n>Connect an authenticator app</ng-container>}
            </button>
            <button i18n class="btn" type="button" [disabled]="busy()" (click)="replaceCodes()">New recovery codes</button>
          </div>
        } @else {
          <p i18n class="flush">It is needed to act as administrator.</p>
          <div><a i18n class="btn" routerLink="/second-factor" [queryParams]="{ returnUrl: '/account/details' }">Continue</a></div>
        }
      } @else if (resource.error()) {
        <p i18n class="flush muted">The status could not be loaded. Reload the page.</p>
      } @else {
        <ui-loading [rows]="2" />
      }
    </section>
  `,
  styles: `
    .flush { margin: 0; }
    .small { font-size: var(--text-sm); }
    .kind { margin-left: var(--space-2); }
    .factors { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-3); }
    .factors li { display: grid; grid-template-columns: 1.5rem 1fr auto; gap: var(--space-3); align-items: center; }
    .few { color: var(--color-warning); font-weight: 600; }
  `,
})
export class SecondFactorPanelComponent {
  private readonly service = inject(SecondFactorService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly resource = rxResource({ stream: () => this.service.status() });
  protected readonly status = computed(() => valueOf(this.resource));
  protected readonly few = computed(() => (this.status()?.recoveryCodesLeft ?? FEW_CODES) < FEW_CODES);
  protected readonly changingApp = signal(false);
  protected readonly addingPasskey = signal(false);
  protected readonly canAddPasskey = passkeysSupported();
  /** The last factor cannot be removed (the backend refuses). */
  protected readonly severalFactors = computed(() => (this.status()?.passkeys.length ?? 0) + (this.status()?.totpEnabledAt ? 1 : 0) > 1);
  protected readonly busy = signal(false);
  protected readonly newCodes = signal<readonly string[] | null>(null);

  protected async replaceCodes(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Create new recovery codes?`,
      message: $localize`The codes you saved before stop working at once.`,
      confirmLabel: $localize`Create new codes`,
    });
    if (!ok) return;
    this.busy.set(true);
    this.service.replaceRecoveryCodes().subscribe({
      next: ({ recoveryCodes }) => {
        this.busy.set(false);
        this.newCodes.set(recoveryCodes);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.toast.error(localErrorMessage(err, $localize`The new codes could not be created. The old ones still work.`));
      },
    });
  }

  protected removePasskey(passkey: Passkey): Promise<void> {
    return this.remove(
      $localize`Remove the passkey "${passkey.label}:label:"?`,
      $localize`It can no longer be used here. Delete it also from the device or the password manager that holds it.`,
      this.service.removePasskey(passkey.id),
    );
  }

  protected removeApp(): Promise<void> {
    return this.remove($localize`Remove the authenticator app?`, $localize`Its codes stop working at once.`, this.service.removeTotp());
  }

  private async remove(title: string, message: string, removal: Observable<void>): Promise<void> {
    if (!(await this.confirm.confirm({ title, message, confirmLabel: $localize`Remove`, danger: true }))) return;
    this.busy.set(true);
    removal.subscribe({
      next: () => {
        this.busy.set(false);
        this.resource.reload();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.toast.error(localErrorMessage(err, $localize`It could not be removed. Try again.`));
      },
    });
  }

  protected finished(): void {
    this.newCodes.set(null);
    this.changingApp.set(false);
    this.addingPasskey.set(false);
    this.resource.reload();
  }
}
