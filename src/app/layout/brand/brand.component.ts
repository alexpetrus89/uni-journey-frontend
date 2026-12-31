import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { InstitutionStore } from '../../core/institution/institution.store';

/** The logo of the university, or an open booklet without one, and its short name set in the serif. */
@Component({
  selector: 'app-brand',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a i18n-ariaLabel [routerLink]="link()" class="brand" ariaLabel="{{ institution.profile().shortName }}, home">
      @if (institution.logoUrl(); as logo) {
        <img [src]="logo" alt="" />
      } @else {
      <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
        <path d="M4 7.5c4-1.6 8-1.6 12 .8v17c-4-2.4-8-2.4-12-.8z" fill="currentColor" opacity=".55" />
        <path d="M28 7.5c-4-1.6-8-1.6-12 .8v17c4-2.4 8-2.4 12-.8z" fill="currentColor" />
        <circle cx="22.5" cy="20.5" r="2.6" fill="var(--color-seal)" />
      </svg>
      }
      <span>{{ institution.profile().shortName }}</span>
    </a>
  `,
  styles: `
    .brand { display: inline-flex; align-items: center; gap: var(--space-2); text-decoration: none; color: inherit; }
    /* the plate keeps a dark logo visible on the dark sidebar */
    img { height: 32px; max-width: 96px; object-fit: contain; padding: 2px; border-radius: var(--radius-sm); background: #fff; }
    span { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: 600; letter-spacing: -0.01em; }
  `,
})
export class BrandComponent {
  protected readonly institution = inject(InstitutionStore);
  readonly link = input<string>('/home');
}
