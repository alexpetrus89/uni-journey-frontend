import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Placeholder lines while data loads; announced to screen readers. */
@Component({
  selector: 'ui-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', 'aria-live': 'polite' },
  template: `
    <span class="visually-hidden">{{ label() }}</span>
    @for (line of lines(); track $index) {
      <span class="line" [style.width.%]="line" aria-hidden="true"></span>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-4) 0; }
    .line { height: 0.9rem; border-radius: var(--radius-sm); background: linear-gradient(90deg, var(--color-surface-sunken), var(--color-line), var(--color-surface-sunken)); background-size: 200% 100%; animation: shimmer 1.4s ease-in-out infinite; }
    @keyframes shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
    @media (prefers-reduced-motion: reduce) { .line { animation: none; } }
  `,
})
export class LoadingComponent {
  readonly rows = input(4);
  readonly label = input($localize`Loading…`);
  protected readonly lines = computed(() => Array.from({ length: this.rows() }, (_, i) => [92, 76, 84, 64][i % 4]));
}
