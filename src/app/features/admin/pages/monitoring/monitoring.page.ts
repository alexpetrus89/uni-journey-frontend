import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';

import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { LOGS_QUERY, MONITORING_TOOLS, ToolId, ToolStatus } from './monitoring.model';

/**
 * The page checks again on its own while it is open: right after `start.ps1` a tool can be up but
 * not ready yet (Loki's /ready answers 503 until its ingester has joined the ring, ~15-30 s), and a
 * single check at opening would keep saying "Not reachable" until the page is reloaded.
 */
export const RECHECK_MS = 15_000;

const STATUS_LABEL: Readonly<Record<ToolStatus, string>> = { checking: $localize`Checking…`, up: $localize`Running`, down: $localize`Not reachable` };

/** Entry point to the monitoring tools, with what each one is for. Administrators only. */
@Component({
  selector: 'app-monitoring',
  imports: [PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './monitoring.page.html',
  styleUrl: './monitoring.page.scss',
})
export class MonitoringPage implements OnInit {
  protected readonly tools = MONITORING_TOOLS;
  protected readonly logsQuery = LOGS_QUERY;
  protected readonly statusLabel = STATUS_LABEL;
  protected readonly status = signal<Readonly<Record<ToolId, ToolStatus>>>(allChecking());
  protected readonly running = computed(() => Object.values(this.status()).filter((s) => s === 'up').length);
  protected readonly checking = computed(() => Object.values(this.status()).includes('checking'));
  protected readonly stateText = computed(() => {
    if (this.checking()) return STATUS_LABEL.checking;
    return this.running() === this.tools.length ? $localize`Everything answers` : $localize`Some tools don't answer`;
  });
  protected readonly copied = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    void this.check();
    const timer = setInterval(() => void this.refresh(), RECHECK_MS);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  /**
   * Readiness of every tool through nginx. Plain fetch, not HttpClient: a tool that is down is
   * information for this page, not an error for the global banner. Redirects are not followed:
   * nginx redirects to the login page when the session is no longer an admin one.
   */
  protected async check(): Promise<void> {
    this.status.set(allChecking());
    await this.refresh();
  }

  /** Same probe without the "Checking…" step: the periodic re-check must not make the page flicker. */
  private async refresh(): Promise<void> {
    await Promise.all(
      this.tools.map(async (tool) => {
        const up = await fetch(tool.health, { credentials: 'same-origin', redirect: 'manual', cache: 'no-store' })
          .then((response) => response.ok)
          .catch(() => false);
        this.status.update((current) => ({ ...current, [tool.id]: up ? 'up' : 'down' }));
      }),
    );
  }

  protected async copyQuery(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.logsQuery);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.copied.set(false);
    }
  }
}

function allChecking(): Record<ToolId, ToolStatus> {
  return { grafana: 'checking', prometheus: 'checking', alloy: 'checking', kafka: 'checking', loki: 'checking' };
}
