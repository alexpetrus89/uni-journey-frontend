import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';

import { API } from '../config/api-endpoints';

/** Mirror of GET /api/v1/password/policy: the backend's password-policy.yml is the single source. */
export interface PasswordPolicy {
  readonly minLength: number;
  readonly maxLength: number;
  readonly specialCharacters: string;
}

/** Used until the backend answers (and if it can't): keep in step with password-policy.yml. */
export const FALLBACK_PASSWORD_POLICY: PasswordPolicy = { minLength: 12, maxLength: 64, specialCharacters: '!@#$%^&*()' };

export interface PasswordRule {
  readonly label: string;
  readonly test: (value: string) => boolean;
}

/** Builds the checklist shown under every new-password field. */
export function passwordRules(policy: PasswordPolicy): readonly PasswordRule[] {
  const specials = [...policy.specialCharacters];
  return [
    {
      label: $localize`${policy.minLength} to ${policy.maxLength} characters`,
      test: (v) => v.length >= policy.minLength && v.length <= policy.maxLength,
    },
    { label: $localize`An uppercase letter`, test: (v) => /[A-Z]/.test(v) },
    { label: $localize`A lowercase letter`, test: (v) => /[a-z]/.test(v) },
    { label: $localize`A number`, test: (v) => /\d/.test(v) },
    { label: $localize`A special character: ${specials.join(' ')}`, test: (v) => specials.some((c) => v.includes(c)) },
  ];
}

@Injectable({ providedIn: 'root' })
export class PasswordPolicyStore {
  private readonly http = inject(HttpClient);
  private readonly state = signal<PasswordPolicy>(FALLBACK_PASSWORD_POLICY);
  private requested = false;

  /** The policy in force; loads it from the backend the first time it is read. */
  readonly policy = computed(() => {
    this.ensureLoaded();
    return this.state();
  });

  readonly rules = computed(() => passwordRules(this.policy()));

  private ensureLoaded(): void {
    if (this.requested) return;
    this.requested = true;
    this.http.get<PasswordPolicy>(API.password.policy).subscribe({
      next: (policy) => this.state.set(policy),
      error: () => undefined, // keep the fallback: the backend still validates on submit
    });
  }
}
