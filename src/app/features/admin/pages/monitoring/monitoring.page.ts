import { ChangeDetectionStrategy, Component, computed, OnInit, signal } from '@angular/core';

import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { LOGS_QUERY, MONITORING_TOOLS, ToolId, ToolStatus } from './monitoring.model';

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

  ngOnInit(): void {
    void this.check();
  }

  /**
   * Readiness of every tool through nginx. Plain fetch, not HttpClient: a tool that is down is
   * information for this page, not an error for the global banner. Redirects are not followed:
   * nginx redirects to the login page when the session is no longer an admin one.
   */
  protected async check(): Promise<void> {
    this.status.set(allChecking());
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
