import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { JourneyYear } from './models/journey.model';

/** The years of the plan inside a hero: one block per course, as wide as its CFU, filled once passed; an elective slot without a course is an outline. */
@Component({
  selector: 'app-journey-bars',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol>
      @for (year of years(); track year.year) {
        <li>
          <p class="year"><span i18n>Year {{ year.year }}</span> <span i18n>{{ year.earnedCfu }} of {{ year.totalCfu }} CFU</span></p>
          <!-- the line above says the same in words -->
          <div class="steps" aria-hidden="true">
            @for (step of year.steps; track step.course.name) {
              <span [style.flex-grow]="step.course.cfu" [class.passed]="step.exam" [class.honours]="step.exam?.withHonors" [title]="step.course.name"></span>
            }
            @for (slot of year.openSlots; track slot.id) { <span class="open" [style.flex-grow]="slot.cfu" i18n-title title="Elective course to choose"></span> }
          </div>
        </li>
      }
    </ol>
  `,
  styleUrl: './journey-bars.component.scss',
})
export class JourneyBarsComponent {
  readonly years = input.required<readonly JourneyYear[]>();
}
