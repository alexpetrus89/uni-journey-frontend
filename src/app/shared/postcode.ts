import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, Validators } from '@angular/forms';

/** The country select holds ISO codes; older accounts may hold a name. */
const ITALY = ['IT', 'ITALIA', 'ITALY'];

export function isItaly(country: string): boolean {
  return ITALY.includes(country.toUpperCase());
}

/** Same rule as Address.POSTCODE_REGEX in the backend: every country writes its own, only the Italian form is known here. */
const ANY_POSTCODE = /^(?=.{3,10}$)(?=.*\d)[A-Za-z0-9]+([ -][A-Za-z0-9]+)*$/;

/** Checks the postcode by the rule of the country chosen, again when the country changes. */
export function checkPostcode(postcode: FormControl<string>, country: FormControl<string>, destroyRef: DestroyRef): void {
  postcode.setValidators([Validators.required, (control: AbstractControl<string>) => {
    const value = control.value.trim();
    return !value || (isItaly(country.value) ? /^\d{5}$/ : ANY_POSTCODE).test(value) ? null : { postcode: true };
  }]);
  postcode.updateValueAndValidity({ emitEvent: false });
  country.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => postcode.updateValueAndValidity());
}

export function postcodeMessage(country: string): string {
  return isItaly(country) ? $localize`The postcode has 5 digits.` : $localize`Use 3 to 10 letters or digits, one digit at least.`;
}
