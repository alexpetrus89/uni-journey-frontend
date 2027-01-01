import { ChangeDetectionStrategy, ChangeDetectorRef, Component, DestroyRef, inject, input, OnInit } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { CountriesService } from '../countries/countries.service';
import { refreshOnEvents } from '../forms-events';
import { ID_KINDS, PersonalIdForm } from './personal-id';

/** The fields of a `.form-grid` that identify a person: an Italian tax code, or a document of another country. */
@Component({
  selector: 'ui-personal-id-fields',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-container [formGroup]="form()">
      <div class="field">
        <label i18n for="idKind">Identified by</label>
        <select id="idKind" formControlName="kind" aria-describedby="idKind-hint">
          @for (known of kinds; track known.kind) { <option [value]="known.kind">{{ known.label }}</option> }
        </select>
        <span i18n class="field__hint" id="idKind-hint">Without an Italian tax code, use a document of your country.</span>
      </div>
      @if (form().controls.kind.value !== 'TAX_CODE') {
        <div class="field">
          <label i18n for="idCountry">Country that issued it</label>
          <select id="idCountry" formControlName="country">
            <option i18n value="">Choose a country</option>
            @for (country of countries; track country.code) { <option [value]="country.code">{{ country.name }}</option> }
          </select>
          @if (form().touched && form().hasError('country')) { <span i18n class="field__error">Required.</span> }
        </div>
      }
      <div class="field">
        <label for="taxCode">{{ numberLabel() }}</label>
        <input id="taxCode" formControlName="number" class="code" autocomplete="off" [attr.maxlength]="form().controls.kind.value === 'TAX_CODE' ? 16 : 30"
               [attr.aria-describedby]="error() ? 'taxCode-error' : null" [attr.aria-invalid]="!!error()" />
        @if (error(); as message) { <span class="field__error" id="taxCode-error">{{ message }}</span> }
      </div>
    </ng-container>
  `,
  styles: `:host { display: contents; }`,
})
export class PersonalIdFieldsComponent implements OnInit {
  private readonly changes = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  readonly form = input.required<PersonalIdForm>();
  /** What the backend answered about it. */
  readonly serverError = input<string | undefined>();

  protected readonly kinds = ID_KINDS;
  /** Italy gives a tax code to its citizens: the backend refuses its documents. */
  protected readonly countries = inject(CountriesService).getCountries().filter((country) => country.code !== 'IT');

  ngOnInit(): void {
    refreshOnEvents(this.form(), this.changes, this.destroyRef);
  }

  protected numberLabel(): string {
    return ID_KINDS.find((known) => known.kind === this.form().controls.kind.value)!.numberLabel;
  }

  protected error(): string | null {
    const server = this.serverError();
    if (server) return server;
    const form = this.form();
    if (!form.controls.number.touched) return null;
    if (form.controls.number.hasError('required')) return $localize`Required.`;
    if (form.hasError('taxCode')) return $localize`The tax code has 16 characters.`;
    if (form.hasError('document')) return $localize`Use 4 to 20 letters or digits.`;
    return null;
  }
}
