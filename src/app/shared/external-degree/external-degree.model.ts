import { AbstractControl, FormControl, FormGroup, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';

/** The bachelor's degree of another university, declared by who enrols in a master's degree course. */
export interface ExternalDegree {
  readonly university: string;
  readonly title: string;
  /** ISO 3166 code. */
  readonly country: string;
  /** ISO date. */
  readonly awardedOn: string;
  /** As the other university writes it: scales differ, nothing is computed with it. */
  readonly grade: string | null;
}

export type ExternalDegreeForm = FormGroup<Record<keyof ExternalDegree, FormControl<string>>>;

/** Only a master asks for a degree: a bachelor or a single-cycle master starts from school. */
export function asksForDegree(graduationClass: string | undefined): boolean {
  return graduationClass === 'MASTER';
}

/** Disabled until {@link askFor}: a disabled group does not hold up the form it is in. */
export function externalDegreeForm(fb: NonNullableFormBuilder): ExternalDegreeForm {
  const form = fb.group({
    university: ['', [notBlank, Validators.maxLength(150)]],
    title: ['', [notBlank, Validators.maxLength(150)]],
    country: ['', Validators.required],
    awardedOn: ['', [Validators.required, notInTheFuture]],
    grade: ['', Validators.maxLength(20)],
  });
  form.disable();
  return form;
}

export function askFor(form: ExternalDegreeForm, needed: boolean): void {
  if (needed === form.enabled) return;
  if (needed) form.enable();
  else form.disable();
}

/** What to send: null when it is not asked for. */
export function externalDegreeOf(form: ExternalDegreeForm): ExternalDegree | null {
  if (form.disabled) return null;
  const v = form.getRawValue();
  return { university: v.university.trim(), title: v.title.trim(), country: v.country, awardedOn: v.awardedOn, grade: v.grade.trim() || null };
}

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function notInTheFuture(control: AbstractControl<string>): ValidationErrors | null {
  // the day where the user is: toISOString would give the one in London
  const today = new Date().toLocaleDateString('sv-SE');
  return control.value > today ? { future: true } : null;
}

export type DeclarationStatus = 'DECLARED' | 'VERIFIED' | 'REJECTED';

/** A degree declared, with what the administration answered. */
export interface DeclaredDegree extends ExternalDegree {
  readonly status: DeclarationStatus;
  /** Why it was rejected. */
  readonly reasons: string | null;
  readonly declaredAt: string;
  readonly decidedAt: string | null;
  readonly version: number;
}

export const DECLARATION_STATUS: Readonly<Record<DeclarationStatus, { readonly label: string; readonly badge: string }>> = {
  DECLARED: { label: $localize`To be verified`, badge: 'badge badge--warning' },
  VERIFIED: { label: $localize`Verified`, badge: 'badge badge--success' },
  REJECTED: { label: $localize`Not accepted`, badge: 'badge badge--danger' },
};
