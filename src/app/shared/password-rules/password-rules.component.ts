import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Same rules as the backend password policy (length, cases, digit, special character). */
const RULES = [
  { label: 'At least 8 characters', test: (v: string) => v.length >= 8 },
  { label: 'An uppercase letter', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'A lowercase letter', test: (v: string) => /[a-z]/.test(v) },
  { label: 'A number', test: (v: string) => /\d/.test(v) },
  { label: 'A special character: ! @ # $ % ^ & * ( )', test: (v: string) => /[!@#$%^&*()]/.test(v) },
] as const;

/** Live checklist under a new-password field. */
@Component({
  selector: 'app-password-rules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './password-rules.component.html',
  styleUrl: './password-rules.component.scss',
})
export class PasswordRulesComponent {
  readonly value = input('');

  protected readonly rules = computed(() => {
    const value = this.value() ?? '';
    return RULES.map((rule) => ({ label: rule.label, ok: rule.test(value) }));
  });

  /** True when every rule passes (parents use it to enable submit). */
  readonly valid = computed(() => this.rules().every((rule) => rule.ok));
}
