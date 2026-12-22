import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The three steps of a registration, shown on both of its pages: past, current and to come. */
@Component({
  selector: 'app-registration-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol>
      @for (label of labels; track label) {
        <li [class.done]="$index + 1 < current()" [attr.aria-current]="$index + 1 === current() ? 'step' : null">
          <span class="number" aria-hidden="true">
            @if ($index + 1 < current()) {<i class="fa-solid fa-check"></i>} @else {{{ $index + 1 }}}
          </span>
          {{ label }}
          @if ($index + 1 < current()) { <span i18n class="visually-hidden">(done)</span> }
        </li>
      }
    </ol>
  `,
  styles: `
    ol { display: flex; flex-wrap: wrap; gap: var(--space-3) var(--space-6); margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: var(--space-2); font-size: var(--text-sm); color: var(--color-hero-muted); }
    li[aria-current] { color: var(--color-hero-ink); font-weight: 600; }
    .number {
      display: grid; place-items: center; flex: none; width: 1.75rem; height: 1.75rem;
      border: 1px solid currentColor; border-radius: 50%; font-weight: 600;
    }
    li[aria-current] .number { background: var(--color-hero-ink); border-color: var(--color-hero-ink); color: var(--color-hero); }
  `,
})
export class RegistrationStepsComponent {
  /** 1 to 3; 4 once everything is done. */
  readonly current = input.required<number>();

  protected readonly labels = [$localize`Your details`, $localize`Confirm your e-mail`, $localize`Choose the password`];
}
