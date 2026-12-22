import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Title of a page, an optional one-line description, an optional way back, and actions (projected). */
@Component({
  selector: 'ui-page-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (back(); as back) {
      <a class="back" [routerLink]="back"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i>{{ backLabel() }}</a>
    }
    <div class="row">
      <div class="text">
        <h1>{{ title() }}</h1>
        @if (description(); as description) {
          <p class="muted">{{ description }}</p>
        }
      </div>
      <div class="actions"><ng-content /></div>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-2); }
    .row { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-4); }
    .text { display: flex; flex-direction: column; gap: var(--space-1); max-width: 46rem; }
    h1 { font-size: var(--text-3xl); }
    h1::first-letter, p::first-letter { text-transform: uppercase; } /* course names are stored in lower case */
    .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
    .actions:empty { display: none; }
    .back { display: inline-flex; align-items: center; gap: var(--space-2); font-size: var(--text-sm); font-weight: 600; text-decoration: none; width: fit-content; }
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
  readonly back = input<string | readonly unknown[] | null>(null);
  readonly backLabel = input('Back');
}
