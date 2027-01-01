import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, input, OnInit } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { CountriesService } from '../countries/countries.service';
import { refreshOnEvents } from '../forms-events';
import { askFor, ExternalDegree, ExternalDegreeForm } from './external-degree.model';

/** The fields of a `.form-grid` for a bachelor's degree taken in another university. */
@Component({
  selector: 'ui-external-degree-fields',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (optional()) {
      <label class="check field--wide">
        <input type="checkbox" [checked]="form().enabled" (change)="toggle($any($event.target).checked)" />
        <span i18n>The bachelor's degree was awarded by another university</span>
      </label>
    }
    @if (form().enabled) {
      <ng-container [formGroup]="form()">
        <p i18n class="muted field--wide">A master needs a bachelor's degree. Write the one you hold: the administration verifies it, and until then you follow the lectures but can't book exams.</p>
        <div class="field">
          <label i18n for="degreeTitle">Title of the degree</label>
          <input id="degreeTitle" formControlName="title" maxlength="150" />
          @if (error('title'); as message) { <span class="field__error">{{ message }}</span> }
        </div>
        <div class="field">
          <label i18n for="degreeUniversity">University that awarded it</label>
          <input id="degreeUniversity" formControlName="university" maxlength="150" />
          @if (error('university'); as message) { <span class="field__error">{{ message }}</span> }
        </div>
        <div class="field">
          <label i18n for="degreeCountry">Country of that university</label>
          <select id="degreeCountry" formControlName="country">
            <option i18n value="">Choose a country</option>
            @for (country of countries; track country.code) { <option [value]="country.code">{{ country.name }}</option> }
          </select>
          @if (error('country'); as message) { <span class="field__error">{{ message }}</span> }
        </div>
        <div class="field">
          <label i18n for="degreeAwardedOn">Awarded on</label>
          <input id="degreeAwardedOn" type="date" formControlName="awardedOn" />
          @if (error('awardedOn'); as message) { <span class="field__error">{{ message }}</span> }
        </div>
        <div class="field">
          <label i18n for="degreeGrade">Final grade, if there is one</label>
          <input id="degreeGrade" formControlName="grade" maxlength="20" aria-describedby="degreeGrade-hint" />
          <span i18n class="field__hint" id="degreeGrade-hint">As your university writes it: it is not converted.</span>
          @if (error('grade'); as message) { <span class="field__error">{{ message }}</span> }
        </div>
      </ng-container>
    }
  `,
  styles: `:host { display: contents; }`,
})
export class ExternalDegreeFieldsComponent implements OnInit {
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = input.required<ExternalDegreeForm>();
  /** The person may hold a bachelor of this university instead: a box tells which. */
  readonly optional = input(false);
  /** The field errors of the backend: `externalDegree.title`. */
  readonly serverErrors = input<Readonly<Record<string, string>>>({});

  protected readonly countries = inject(CountriesService).getCountries();

  ngOnInit(): void {
    refreshOnEvents(this.form(), this.changes, this.destroyRef);
  }

  protected toggle(elsewhere: boolean): void {
    askFor(this.form(), elsewhere);
  }

  protected error(name: keyof ExternalDegree): string | null {
    const server = this.serverErrors()[`externalDegree.${name}`] ?? this.serverErrors()[name];
    if (server) return server;
    const control = this.form().controls[name];
    if (!control.touched || !control.invalid) return null;
    if (control.hasError('required')) return $localize`Required.`;
    return control.hasError('future') ? $localize`This day is still to come.` : $localize`Too long.`;
  }
}
