import { DatePipe, KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { actionLabel, AuditFilters, NO_AUDIT_FILTERS } from '../../models/audit.model';
import { AuditService } from '../../services/audit.service';

const PAGE_SIZE = 25;

/**
 * /user_admin/audit: who did what, on what, when and from where, newest first. Filters apply on
 * submit (not on every keystroke) and reset the page.
 */
@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, KeyValuePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-log.page.html',
  styles: `
    .filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: var(--space-3); align-items: end; }
    .details { display: flex; flex-wrap: wrap; gap: var(--space-1); }
    .nowrap { white-space: nowrap; }
  `,
})
export class AuditLogPage {
  private readonly audit = inject(AuditService);

  /** The filters being edited in the form, applied by "Search". */
  protected readonly draft = signal<AuditFilters>(NO_AUDIT_FILTERS);
  protected readonly filters = signal<AuditFilters>(NO_AUDIT_FILTERS);
  protected readonly page = signal(0);

  protected readonly actions = rxResource({ stream: () => this.audit.actions() });
  /** The filter still works without the list of actions, so its failure is not shown. */
  protected readonly actionNames = computed(() => valueOf(this.actions) ?? []);
  protected readonly result = rxResource({
    params: () => ({ filters: this.filters(), page: this.page() }),
    stream: ({ params }) => this.audit.search(params.filters, params.page, PAGE_SIZE),
  });
  protected readonly total = computed(() => valueOf(this.result)?.totalElements ?? 0);
  protected readonly lastPage = computed(() => Math.max(0, Math.ceil(this.total() / PAGE_SIZE) - 1));
  protected readonly filtered = computed(() => JSON.stringify(this.filters()) !== JSON.stringify(NO_AUDIT_FILTERS));
  protected readonly label = actionLabel;
  protected readonly emptyText = computed(() =>
    this.filtered() ? $localize`No record matches these filters.` : $localize`Actions appear here as people use the application.`);

  protected edit<K extends keyof AuditFilters>(key: K, value: AuditFilters[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  protected search(): void {
    this.filters.set(this.draft());
    this.page.set(0);
  }

  protected clear(): void {
    this.draft.set(NO_AUDIT_FILTERS);
    this.search();
  }
}
