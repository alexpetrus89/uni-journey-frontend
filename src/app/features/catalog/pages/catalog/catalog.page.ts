import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-catalog',
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalog.page.html',
  styleUrl: './catalog.page.scss',
})
export class CatalogPage {
  private readonly catalog = inject(CatalogService);

  protected readonly courses = rxResource({ stream: () => this.catalog.getCatalog() });
  protected readonly query = signal('');
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = [...(this.courses.value() ?? [])].sort((a, b) => a.name.localeCompare(b.name));
    return q ? all.filter((c) => `${c.name} ${c.graduationClass}`.toLowerCase().includes(q)) : all;
  });
}
