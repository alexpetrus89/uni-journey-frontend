import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { ExaminationOutcome, resolveOutcomeResult } from './models/examination-outcome.model';

/** The grade of a result, first element of a list row; a cross when the exam was not passed. */
@Component({
  selector: 'app-grade-tile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (passed()) {
      <span class="tile tile--grade" [class.honours]="outcome().withHonors">
        {{ outcome().grade }}@if (outcome().withHonors) {<abbr i18n-title title="cum laude">L</abbr>}
      </span>
    } @else {
      <span class="tile tile--failed" aria-hidden="true"><i class="fa-solid fa-xmark"></i></span>
    }
  `,
  styles: ':host { flex: none; }',
})
export class GradeTileComponent {
  readonly outcome = input.required<ExaminationOutcome>();
  protected readonly passed = computed(() => resolveOutcomeResult(this.outcome()) === 'PASSED');
}
