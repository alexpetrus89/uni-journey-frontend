import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { ServerControlService } from '../../services/server-control.service';

/** What the page shows after a button: from the request to the server's return. */
export type ServerState =
  | 'idle'
  | 'stopping'     // request accepted, the instance stops in a moment
  | 'waiting'      // restart: down, waiting for the supervisor to start it again
  | 'back'         // restart: answering again
  | 'not-back'     // restart: still down after the wait (nobody restarts it, e.g. start.ps1)
  | 'stopped';     // shutdown: down, as asked

/**
 * /user_admin/server: restart or stop the backend instance this page talks to, with the 6-digit
 * system PIN. After a restart it checks every POLL_MS whether the backend answers again, for at most
 * WAIT_MS.
 */
@Component({
  selector: 'app-server',
  imports: [PageHeaderComponent, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './server.page.html',
  styleUrl: './server.page.scss',
})
export class ServerPage {
  static readonly POLL_MS = 2_000;
  static readonly WAIT_MS = 180_000;

  private readonly server = inject(ServerControlService);
  private readonly confirm = inject(ConfirmService);
  private destroyed = false;

  protected readonly state = signal<ServerState>('idle');
  protected readonly error = signal<string | null>(null);
  protected readonly pin = signal('');
  protected readonly pinComplete = computed(() => /^\d{6}$/.test(this.pin()));
  protected readonly busy = computed(() => this.state() === 'stopping' || this.state() === 'waiting');

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  protected async restart(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Restart the server?`,
      message: $localize`The backend stops: requests in progress are completed, then everyone is disconnected until it is back, usually within a minute. start.ps1 and the Docker container start it again by themselves.`,
      confirmLabel: $localize`Restart`,
      danger: true,
    });
    if (!ok) return;
    if (await this.send(() => this.server.restart(this.pin()))) await this.waitForReturn();
  }

  protected async shutdown(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Stop the server?`,
      message: $localize`The backend stops and stays off: nobody can use UniJourney until it is started again (start.ps1, or the container).`,
      confirmLabel: $localize`Stop the server`,
      danger: true,
    });
    if (!ok) return;
    if (await this.send(() => this.server.shutdown(this.pin()))) this.state.set('stopped');
  }

  private async send(request: () => Promise<string>): Promise<boolean> {
    this.error.set(null);
    this.state.set('stopping');
    try {
      await request();
      this.pin.set('');
      return true;
    } catch (err) {
      this.state.set('idle');
      this.pin.set('');
      this.error.set(localErrorMessage(err as ApiError, $localize`The server didn't accept the request. Nothing was stopped.`, {
        SYSTEM_PIN_INVALID: $localize`Wrong PIN. Nothing was stopped.`,
        SYSTEM_PIN_LOCKED: $localize`Too many wrong PINs: restart and stop are refused for 15 minutes.`,
        SYSTEM_PIN_NOT_CONFIGURED: $localize`No system PIN is configured: add SYSTEM_CONTROL_PIN (6 digits) to secret/uni-journey/backend in Vault and restart the backend.`,
      }));
      return false;
    }
  }

  /** First the instance must go away, then come back. */
  private async waitForReturn(): Promise<void> {
    const deadline = Date.now() + ServerPage.WAIT_MS;
    let wentDown = false;
    while (!this.destroyed && Date.now() < deadline) {
      await new Promise((resolve) => setTimeout(resolve, ServerPage.POLL_MS));
      const up = await this.server.isUp();
      if (!up) {
        wentDown = true;
        this.state.set('waiting');
      } else if (wentDown) {
        this.state.set('back');
        return;
      }
    }
    if (!this.destroyed) this.state.set(wentDown ? 'not-back' : 'back');
  }
}
