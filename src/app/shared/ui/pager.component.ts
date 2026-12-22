import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { hasLink, HalLinks, PageMetadata, Rels } from '../../core/hal/hal.model';

/** Previous/next for a HAL page: the buttons exist only when the backend sends the links. */
@Component({
  selector: 'ui-pager',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (page().totalPages > 1) {
      <nav i18n-aria-label class="spread" aria-label="Pagination">
        <button class="btn btn--sm" type="button" [disabled]="!hasPrev()" (click)="navigate.emit(rels.PREV)">
          <i class="fa-solid fa-chevron-left" aria-hidden="true"></i> {{ prevLabel() }}
        </button>
        <span i18n class="muted">Page {{ page().number + 1 }} of {{ page().totalPages }}</span>
        <button class="btn btn--sm" type="button" [disabled]="!hasNext()" (click)="navigate.emit(rels.NEXT)">
          {{ nextLabel() }} <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </button>
      </nav>
    }
  `,
  styles: `:host { display: block; } .muted { font-size: var(--text-sm); }`,
})
export class PagerComponent {
  readonly page = input.required<PageMetadata>();
  readonly links = input.required<HalLinks>();
  readonly prevLabel = input($localize`Previous`);
  readonly nextLabel = input($localize`Next`);
  readonly navigate = output<string>();

  protected readonly rels = Rels;
  protected readonly hasPrev = computed(() => hasLink({ _links: this.links() }, Rels.PREV));
  protected readonly hasNext = computed(() => hasLink({ _links: this.links() }, Rels.NEXT));
}
