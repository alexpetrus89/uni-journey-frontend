import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** What to show instead of an empty list: what is missing and, projected, what to do about it. */
@Component({
  selector: 'ui-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <i class="fa-solid {{ icon() }}" aria-hidden="true"></i>
    <p class="title">{{ title() }}</p>
    @if (text(); as text) { <p class="muted">{{ text }}</p> }
    <ng-content />
  `,
  styles: `
    :host { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); padding: var(--space-7) var(--space-5); text-align: center; }
    i { font-size: 1.75rem; color: var(--color-line-strong); margin-bottom: var(--space-2); }
    .title { font-weight: 600; }
    .muted { max-width: 32rem; }
  `,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly text = input<string | null>(null);
  readonly icon = input('fa-inbox');
}
