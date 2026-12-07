import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Wordmark: an open booklet and the name set in the serif. */
@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a i18n-aria-label [routerLink]="link()" class="brand" aria-label="Uni Journey, home">
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <path d="M4 7.5c4-1.6 8-1.6 12 .8v17c-4-2.4-8-2.4-12-.8z" fill="currentColor" opacity=".55" />
        <path d="M28 7.5c-4-1.6-8-1.6-12 .8v17c4-2.4 8-2.4 12-.8z" fill="currentColor" />
        <circle cx="22.5" cy="20.5" r="2.6" fill="var(--color-seal)" />
      </svg>
      <span i18n>Uni Journey</span>
    </a>
  `,
  styles: `
    .brand { display: inline-flex; align-items: center; gap: var(--space-2); text-decoration: none; color: inherit; }
    span { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: 600; letter-spacing: -0.01em; }
  `,
})
export class BrandComponent {
  readonly link = input<string>('/home');
}
