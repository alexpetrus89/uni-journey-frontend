import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { hasLink } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { BlockedIp, BlockedIpRels } from '../../models/blocked-ip.model';
import { BlockedIpsService } from '../../services/blocked-ips.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

/**
 * /user_admin/blocked-ips: IPs blocked by too many failed sign-ins. A block ends by itself;
 * "Unblock" follows the item's `unblock` link to lift it early.
 */
@Component({
  selector: 'app-blocked-ips',
  imports: [DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './blocked-ips.page.html',
})
export class BlockedIpsPage {
  private readonly service = inject(BlockedIpsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly blocked = rxResource({ stream: () => this.service.list() });
  protected readonly busyIp = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected canUnblock(item: BlockedIp): boolean {
    return hasLink(item, BlockedIpRels.UNBLOCK);
  }

  protected async unblock(item: BlockedIp): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Unblock this IP?`,
      message: $localize`Sign-ins from ${item.ip}:ip: will be accepted again and its failed attempts start from zero.`,
      confirmLabel: $localize`Unblock IP`,
    });
    if (!ok) return;
    this.error.set(null);
    this.busyIp.set(item.ip);
    this.service.unblock(item).subscribe({
      next: () => this.done(item, $localize`${item.ip}:ip: can sign in again.`),
      error: (err: ApiError) => {
        if (err?.status === 404) {
          this.done(item, $localize`The block on ${item.ip}:ip: had already expired.`);
          return;
        }
        this.busyIp.set(null);
        this.error.set(localErrorMessage(err, $localize`The IP could not be unblocked.`));
      },
    });
  }

  private done(item: BlockedIp, message: string): void {
    this.busyIp.set(null);
    this.blocked.update((list) => list?.filter((b) => b.ip !== item.ip));
    this.toast.success(message);
  }
}
