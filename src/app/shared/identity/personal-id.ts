import { Pipe, PipeTransform } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';

/**
 * What identifies a person: the Italian tax code, or a document of another country. The API has one text for both (field
 * `taxCode`): `RSSMRA80E15H501Z`, or `PASSPORT FR 12AB34567`.
 */
export type IdKind = 'TAX_CODE' | 'PASSPORT' | 'NATIONAL_ID';

export type PersonalIdForm = FormGroup<{ kind: FormControl<IdKind>; country: FormControl<string>; number: FormControl<string> }>;

export const ID_KINDS: readonly { readonly kind: IdKind; readonly label: string; readonly numberLabel: string }[] = [
  { kind: 'TAX_CODE', label: $localize`Italian tax code`, numberLabel: $localize`Tax code` },
  { kind: 'PASSPORT', label: $localize`Passport`, numberLabel: $localize`Passport number` },
  { kind: 'NATIONAL_ID', label: $localize`Identity card of another country`, numberLabel: $localize`Identity card number` },
];

export function personalIdForm(fb: NonNullableFormBuilder): PersonalIdForm {
  return fb.group({ kind: ['TAX_CODE' as IdKind], country: [''], number: ['', Validators.required] }, { validators: wellFormed });
}

/** Same rules as TaxCode and ForeignDocument in the backend. */
function wellFormed(form: AbstractControl): ValidationErrors | null {
  const { kind, country, number } = (form as PersonalIdForm).getRawValue();
  if (kind === 'TAX_CODE') return !number || /^[A-Za-z0-9]{16}$/.test(number.trim()) ? null : { taxCode: true };
  if (!country) return { country: true };
  return !number || /^[A-Za-z0-9]{4,20}$/.test(number.replace(/[\s-]/g, '')) ? null : { document: true };
}

/** The text of the API. */
export function personalIdOf({ kind, country, number }: ReturnType<PersonalIdForm['getRawValue']>): string {
  return kind === 'TAX_CODE' ? number.trim().toUpperCase() : `${kind} ${country} ${number.replace(/[\s-]/g, '').toUpperCase()}`;
}

function read(value: string): { kind: IdKind; country: string | null; number: string } {
  const [kind, country, number] = value.split(' ');
  return number && (kind === 'PASSPORT' || kind === 'NATIONAL_ID') ? { kind, country, number } : { kind: 'TAX_CODE', country: null, number: value };
}

/** "Passport number", "Tax code"... */
@Pipe({ name: 'personalIdLabel' })
export class PersonalIdLabelPipe implements PipeTransform {
  transform(value: string): string {
    const { kind } = read(value);
    return ID_KINDS.find((known) => known.kind === kind)!.numberLabel;
  }
}

/** "12AB34567 (FR)", or the tax code as it is. */
@Pipe({ name: 'personalIdNumber' })
export class PersonalIdNumberPipe implements PipeTransform {
  transform(value: string): string {
    const { country, number } = read(value);
    return country ? `${number} (${country})` : number;
  }
}
