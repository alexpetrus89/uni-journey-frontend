import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Day and month as a calendar leaf, first element of a list row. */
@Component({
  selector: 'ui-date-tile',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <time class="tile" [attr.datetime]="date()">
      <span class="day">{{ date() | date: 'd' }}</span> <span class="month">{{ date() | date: 'MMM' }}</span>
    </time>
  `,
  styles: `
    :host { flex: none; }
    .tile { flex-direction: column; gap: 3px; }
    .day { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: 600; }
    .month { font-size: var(--text-xs); color: var(--color-ink-muted); }
  `,
})
export class DateTileComponent {
  /** ISO date (yyyy-MM-dd). */
  readonly date = input.required<string>();
}
