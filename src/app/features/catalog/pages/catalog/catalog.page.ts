import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { valueOf } from '../../../../shared/resource';
import { CatalogService } from '../../services/catalog.service';
import { degreeLevel, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

@Component({
  selector: 'app-catalog',
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './catalog.page.html',
  styleUrl: './catalog.page.scss',
})
export class CatalogPage {
  private readonly catalog = inject(CatalogService);

  protected readonly courses = rxResource({ stream: () => this.catalog.getCatalog() });
  protected readonly failed = computed(() => this.courses.error() !== undefined);
  protected readonly query = signal('');
  protected readonly all = computed(() => [...(valueOf(this.courses) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));
  /** One group per level, bachelor first. */
  protected readonly levels = computed(() =>
    [...new Set(this.all().map((c) => c.graduationClass))].sort().map((graduationClass) => {
      const courses = this.all().filter((c) => c.graduationClass === graduationClass);
      return { graduationClass, title: levelTitle(graduationClass), courses, total: courses.length };
    }),
  );
  /** The groups with a course that matches the search, by name or level. */
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.levels()
      .map((level) => ({ ...level, courses: level.courses.filter((c) => `${c.name} ${level.title}`.toLowerCase().includes(q)) }))
      .filter((level) => level.courses.length > 0);
  });
}

function levelTitle(graduationClass: string): string {
  switch (graduationClass) {
    case 'BACHELOR':
      return $localize`Bachelor degrees`;
    case 'MASTER':
      return $localize`Master degrees`;
    case 'SINGLE_CYCLE':
      return $localize`Single-cycle master degrees`;
    default:
      return degreeLevel(graduationClass);
  }
}
