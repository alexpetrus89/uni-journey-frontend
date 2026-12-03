import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { PasswordPolicyStore } from '../../core/password-policy/password-policy.store';

/** Live checklist under a new-password field. The rules come from the backend password policy. */
@Component({
  selector: 'app-password-rules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './password-rules.component.html',
  styleUrl: './password-rules.component.scss',
})
export class PasswordRulesComponent {
  private readonly policy = inject(PasswordPolicyStore);

  readonly value = input('');

  protected readonly rules = computed(() => {
    const value = this.value() ?? '';
    return this.policy.rules().map((rule) => ({ label: rule.label, ok: rule.test(value) }));
  });

  /** True when every rule passes (parents use it to enable submit). */
  readonly valid = computed(() => this.rules().every((rule) => rule.ok));
}
