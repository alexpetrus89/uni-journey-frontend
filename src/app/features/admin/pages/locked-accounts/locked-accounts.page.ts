import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { hasLink } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { AccountRels, accountIdOf, LockedAccount, PROFILE_ROLES, profileRoles } from '../../models/account.model';
import { AccountsService } from '../../services/accounts.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

/**
 * /user_admin/locked-accounts: accounts locked by too many wrong passwords, most recent first.
 * "Unlock" follows the item's `unlock` link; "Open" leads to the account, where a new password can be set.
 */
@Component({
  selector: 'app-locked-accounts',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './locked-accounts.page.html',
})
export class LockedAccountsPage {
  private readonly accounts = inject(AccountsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly locked = rxResource({ stream: () => this.accounts.locked() });
  protected readonly busyId = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly accountId = accountIdOf;

  protected canUnlock(item: LockedAccount): boolean {
    return hasLink(item, AccountRels.UNLOCK);
  }

  protected roleLabels(item: LockedAccount): string {
    const roles = profileRoles(item);
    return PROFILE_ROLES.filter((r) => roles.includes(r.role)).map((r) => r.label).join(', ');
  }

  protected async unlock(item: LockedAccount): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Unlock this account?`,
      message: $localize`${item.firstName} ${item.lastName} will be able to sign in again with the current password.`,
      confirmLabel: $localize`Unlock account`,
    });
    if (!ok) return;
    this.error.set(null);
    this.busyId.set(item.id);
    this.accounts.unlock(item).subscribe({
      next: () => {
        this.busyId.set(null);
        this.locked.update((list) => list?.filter((l) => l.id !== item.id));
        this.toast.success($localize`${item.firstName} ${item.lastName} can sign in again.`);
      },
      error: (err: ApiError) => {
        this.busyId.set(null);
        this.error.set(err?.code === 'SELF_ACTION_FORBIDDEN'
          ? $localize`You can't unlock your own account here: use "Forgot password" on the sign-in page.`
          : (localErrorMessage(err, $localize`The account could not be unlocked.`)));
      },
    });
  }
}
