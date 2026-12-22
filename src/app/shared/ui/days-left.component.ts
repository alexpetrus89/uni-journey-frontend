import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { daysUntil } from '../days-until';

/** "today", "tomorrow", "in 9 days"; highlighted in the last week. */
@Component({
  selector: 'ui-days-left',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span i18n class="badge" [class.badge--warning]="days() <= 7">{days(), plural, =0 {today} =1 {tomorrow} other {in {{ days() }} days}}</span>`,
})
export class DaysLeftComponent {
  /** ISO date (yyyy-MM-dd), today or later. */
  readonly date = input.required<string>();
  protected readonly days = computed(() => daysUntil(this.date()));
}
