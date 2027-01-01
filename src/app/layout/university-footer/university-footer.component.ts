import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { InstitutionStore } from '../../core/institution/institution.store';

/** Name and contacts of the university, at the end of every page. A contact that is missing is not shown. */
@Component({
  selector: 'app-university-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer>
      <span class="name">{{ institution.name() }}</span>
      @if (profile(); as p) {
        <address>
          @if (p.address) { <span>{{ p.address }}</span> }
          @if (p.phone) { <a [href]="dial()">{{ p.phone }}</a> }
          @if (p.email) { <a [href]="'mailto:' + p.email">{{ p.email }}</a> }
          @if (p.website) { <a [href]="p.website" target="_blank" rel="noopener">{{ site() }}</a> }
        </address>
      }
    </footer>
  `,
  styles: `
    footer {
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2) var(--space-5);
      padding: var(--space-5); border-top: 1px solid var(--color-line);
      font-size: var(--text-sm); color: var(--color-ink-muted);
    }
    .name { font-family: var(--font-serif); color: var(--color-ink); }
    address { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-4); font-style: normal; }
  `,
})
export class UniversityFooterComponent {
  protected readonly institution = inject(InstitutionStore);
  protected readonly profile = this.institution.profile;
  protected readonly dial = computed(() => 'tel:' + (this.profile().phone ?? '').replace(/[^+\d]/g, ''));
  protected readonly site = computed(() => (this.profile().website ?? '').replace(/^https:\/\//i, '').replace(/\/$/, ''));
}
