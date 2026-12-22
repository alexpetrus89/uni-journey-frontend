import { DatePipe, KeyValuePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { HalPage } from '../../../../core/hal/hal.model';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { PagerComponent } from '../../../../shared/ui/pager.component';
import { actionLabel, AuditEvent, AuditFilters, NO_AUDIT_FILTERS } from '../../models/audit.model';
import { AuditService } from '../../services/audit.service';

const PAGE_SIZE = 25;

/**
 * /user_admin/audit: who did what, on what, when and from where, newest first. Filters apply on
 * submit (not on every keystroke) and reset the page.
 */
@Component({
  selector: 'app-audit-log',
  imports: [DatePipe, KeyValuePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, PagerComponent],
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
  /** The first page of a search, or a paging link (`rel`) of the page `from`. */
  private readonly request = signal<{ filters: AuditFilters; from?: HalPage<AuditEvent>; rel?: string }>({ filters: NO_AUDIT_FILTERS });

  protected readonly actions = rxResource({ stream: () => this.audit.actions() });
  /** The filter still works without the list of actions, so its failure is not shown. */
  protected readonly actionNames = computed(() => valueOf(this.actions) ?? []);
  protected readonly result = rxResource({
    params: () => this.request(),
    stream: ({ params }) =>
      params.from && params.rel ? this.audit.searchPage(params.from, params.rel) : this.audit.search(params.filters, PAGE_SIZE),
  });
  protected readonly current = computed(() => valueOf(this.result));
  protected readonly total = computed(() => this.current()?.page.totalElements ?? 0);
  protected readonly filtered = computed(() => JSON.stringify(this.filters()) !== JSON.stringify(NO_AUDIT_FILTERS));
  protected readonly label = actionLabel;
  protected readonly emptyText = computed(() =>
    this.filtered() ? $localize`No record matches these filters.` : $localize`Actions appear here as people use the application.`);

  protected edit<K extends keyof AuditFilters>(key: K, value: AuditFilters[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  protected search(): void {
    this.filters.set(this.draft());
    this.request.set({ filters: this.draft() });
  }

  protected goTo(rel: string): void {
    const from = this.current();
    if (from) this.request.set({ filters: this.filters(), from, rel });
  }

  protected clear(): void {
    this.draft.set(NO_AUDIT_FILTERS);
    this.search();
  }
}
