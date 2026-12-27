import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { valueOf } from '../../../shared/resource';
import { ToastService } from '../../../shared/services/toast.service';
import { ConfirmService } from '../../../shared/ui/confirm.service';
import { LoadingComponent } from '../../../shared/ui/loading.component';
import { SecondFactorService } from '../services/second-factor.service';
import { RecoveryCodesComponent } from './recovery-codes.component';
import { TotpSetupComponent } from './totp-setup.component';

/** Below this the panel suggests new recovery codes. */
const FEW_CODES = 3;

/** "My account" of an administrator: the authenticator app in use and the recovery codes left. */
@Component({
  selector: 'app-second-factor-panel',
  imports: [DatePipe, RouterLink, LoadingComponent, RecoveryCodesComponent, TotpSetupComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel stack" aria-labelledby="mfa-title">
      <h2 i18n id="mfa-title" class="flush">Two-step verification</h2>
      @if (newCodes(); as codes) {
        <app-recovery-codes [codes]="codes" (done)="finished()" />
      } @else if (changingApp()) {
        <app-totp-setup (done)="finished()" />
        <div><button i18n class="btn btn--ghost" type="button" (click)="changingApp.set(false)">Cancel</button></div>
      } @else if (status(); as s) {
        @if (s.state === 'PROVED') {
          <p class="flush">
            <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
            <ng-container i18n>Authenticator app connected on {{ s.totpEnabledAt | date: 'longDate' }}.</ng-container>
          </p>
          <p class="flush" [class.few]="few()" i18n>Recovery codes left: {{ s.recoveryCodesLeft }}.</p>
          <div class="cluster">
            <button i18n class="btn" type="button" (click)="changingApp.set(true)">Change phone or app</button>
            <button i18n class="btn" type="button" [disabled]="replacing()" (click)="replaceCodes()">New recovery codes</button>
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
    .fa-shield-halved { margin-right: var(--space-2); }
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
  protected readonly replacing = signal(false);
  protected readonly newCodes = signal<readonly string[] | null>(null);

  protected async replaceCodes(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Create new recovery codes?`,
      message: $localize`The codes you saved before stop working at once.`,
      confirmLabel: $localize`Create new codes`,
    });
    if (!ok) return;
    this.replacing.set(true);
    this.service.replaceRecoveryCodes().subscribe({
      next: ({ recoveryCodes }) => {
        this.replacing.set(false);
        this.newCodes.set(recoveryCodes);
      },
      error: (err: ApiError) => {
        this.replacing.set(false);
        this.toast.error(localErrorMessage(err, $localize`The new codes could not be created. The old ones still work.`));
      },
    });
  }

  protected finished(): void {
    this.newCodes.set(null);
    this.changingApp.set(false);
    this.resource.reload();
  }
}
