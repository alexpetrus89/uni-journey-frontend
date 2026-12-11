import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';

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
 * /user_admin/server: restart or stop the backend instance this page talks to. After a restart it
 * checks every POLL_MS whether the backend answers again, for at most WAIT_MS.
 */
@Component({
  selector: 'app-server',
  imports: [PageHeaderComponent],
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

  constructor() {
    inject(DestroyRef).onDestroy(() => (this.destroyed = true));
  }

  protected async restart(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Restart the server?`,
      message: $localize`The backend stops for a few seconds: requests in progress are completed, then everyone is disconnected until it is back. It starts again only if something supervises it (the Docker container does). Started with start.ps1 it stays off: run start.ps1 again.`,
      confirmLabel: $localize`Restart`,
      danger: true,
    });
    if (!ok) return;
    if (await this.send(() => this.server.restart())) await this.waitForReturn();
  }

  protected async shutdown(): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Stop the server?`,
      message: $localize`The backend stops and stays off: nobody can use UniJourney until it is started again (start.ps1, or the container).`,
      confirmLabel: $localize`Stop the server`,
      danger: true,
    });
    if (!ok) return;
    if (await this.send(() => this.server.shutdown())) this.state.set('stopped');
  }

  private async send(request: () => Promise<string>): Promise<boolean> {
    this.error.set(null);
    this.state.set('stopping');
    try {
      await request();
      return true;
    } catch {
      this.state.set('idle');
      this.error.set($localize`The server didn't accept the request. Nothing was stopped.`);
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
