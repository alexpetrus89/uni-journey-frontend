import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { API } from '../../../../core/config/api-endpoints';
import { VAULT_UI_URL } from '../../../../layout/app-shell/nav';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';

/**
 * /user_admin/vault: where nginx sends the super admin when the Vault UI wants a second factor of
 * the last 30 minutes. It asks the same question as nginx: the refusal opens the code dialog, the
 * answer opens Vault.
 */
@Component({
  selector: 'app-vault',
  imports: [PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page--narrow">
      <ui-page-header i18n-title i18n-description title="Secrets (Vault)" description="Vault holds every secret of the system: it opens after a verification code of the last 30 minutes." />
      <div><button class="btn btn--primary" type="button" [disabled]="opening()" (click)="open()">
        @if (opening()) {<ng-container i18n>Opening…</ng-container>} @else {<ng-container i18n>Open Vault</ng-container>}
      </button></div>
    </div>
  `,
})
export class VaultPage {
  private readonly http = inject(HttpClient);
  private readonly location = inject(DOCUMENT).location;

  protected readonly opening = signal(false);

  constructor() {
    void this.open();
  }

  protected async open(): Promise<void> {
    this.opening.set(true);
    try {
      await firstValueFrom(this.http.get(API.system.vault), { defaultValue: null });
      this.location.assign(VAULT_UI_URL);
    } catch {
      this.opening.set(false); // cancelled, or already told by the interceptor: the button tries again
    }
  }
}
