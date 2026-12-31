import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { Evaluation } from '../models/degree-change.model';

/** What both kinds of file share: the credits already earned have no year to start from and nothing to confirm. */
type Answer = Pick<Evaluation, 'at' | 'note' | 'recognized'> & Partial<Pick<Evaluation, 'entryYear' | 'confirmBy'>>;

/** What the professor answered: comment, year to start from and recognised exams. */
@Component({
  selector: 'app-evaluation-answer',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 i18n>Answer of {{ evaluation().at | date: 'longDate' }}</h3>
    @if (evaluation().note; as note) { <p class="note">{{ note }}</p> }
    @if (evaluation().entryYear; as year) {
      @if (forStudent()) { <p i18n>You start from year {{ year }}.</p> } @else { <p i18n>The student starts from year {{ year }}.</p> }
      @if (evaluation().confirmBy; as day) { <p><strong i18n>To be confirmed by {{ day | date: 'longDate' }}.</strong></p> }
    }
    @if (evaluation().recognized.length) {
      <p i18n class="caption">Recognised exams</p>
      <ul class="list">
        @for (found of evaluation().recognized; track found.course) {
          <li>
            <span class="what">
              <strong>{{ found.course }}</strong>
              <span class="muted small"><ng-container i18n>{{ found.cfu }} CFU</ng-container> · <ng-container i18n>from {{ found.exams.join(', ') }}</ng-container></span>
            </span>
            <span class="row-end num">{{ found.grade }}@if (found.honors) {&ngsp;<ng-container i18n>with honours</ng-container>}</span>
          </li>
        }
      </ul>
    } @else if (evaluation().entryYear) {
      <p i18n class="muted">No exam is recognised.</p>
    }
  `,
  styles: `
    :host { display: block; }
    h3 { font-family: var(--font-sans); font-size: var(--text-sm); }
    p { margin: var(--space-1) 0; }
    .note { white-space: pre-line; overflow-wrap: anywhere; }
    .caption { margin-top: var(--space-3); font-size: var(--text-sm); font-weight: 600; }
  `,
})
export class EvaluationAnswerComponent {
  readonly evaluation = input.required<Answer>();
  /** False on the professor's side. */
  readonly forStudent = input(true);
}
