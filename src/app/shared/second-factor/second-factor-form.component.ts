import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../core/models/error/api-error.model';
import { localErrorMessage } from '../../core/models/error/error-messages';
import { passkeysSupported } from '../../core/session/passkeys';
import { SecondFactorRequest } from '../../core/session/session.model';
import { SessionStore } from '../../core/session/session.store';
import { valueOf } from '../resource';
import { LoadingComponent } from '../ui/loading.component';
import { SecondFactorService } from './second-factor.service';

type Method = SecondFactorRequest['method'] | 'PASSKEY';

/**
 * Proves the second factor to the backend with one of the methods the account has. A passkey comes
 * first: it is quicker, and it cannot be given to a fake site.
 */
@Component({
  selector: 'app-second-factor-form',
  imports: [ReactiveFormsModule, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './second-factor-form.component.html',
  styles: `
    .flush { margin: 0; }
    .otp { max-width: 12rem; font-size: var(--text-lg); font-variant-numeric: tabular-nums; letter-spacing: 0.15em; }
    .recovery { max-width: 22rem; }
  `,
})
export class SecondFactorFormComponent {
  private readonly session = inject(SessionStore);
  private readonly service = inject(SecondFactorService);

  /** The backend accepted the proof. */
  readonly proved = output<void>();

  private readonly status = rxResource({ stream: () => this.service.status() });
  /** Best first. If the status cannot be read, the methods that need nothing from it. */
  private readonly methods = computed<readonly Method[]>(() => {
    const status = valueOf(this.status);
    if (!status) return this.status.error() ? ['TOTP', 'RECOVERY_CODE'] : [];
    const methods: Method[] = [];
    if (status.passkeys.length > 0 && passkeysSupported()) methods.push('PASSKEY');
    if (status.totpEnabledAt) methods.push('TOTP');
    return [...methods, 'RECOVERY_CODE'];
  });
  private readonly chosen = signal<Method | null>(null);
  protected readonly method = computed<Method | null>(() => this.chosen() ?? this.methods()[0] ?? null);
  protected readonly others = computed(() => this.methods().filter((method) => method !== this.method()));

  protected readonly form = inject(NonNullableFormBuilder).group({ code: ['', Validators.required] });
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected use(method: Method): void {
    this.chosen.set(method);
    this.form.reset();
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    const method = this.method();
    if (this.submitting() || !method) return;
    const code = this.form.getRawValue().code.replace(/\s/g, '');
    if (method !== 'PASSKEY' && !code) {
      this.error.set($localize`Type the code.`);
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    try {
      await (method === 'PASSKEY' ? this.session.provePasskey() : this.session.proveSecondFactor({ method, code }));
      this.proved.emit();
    } catch (err) {
      this.form.reset();
      this.error.set(method === 'PASSKEY' ? passkeyError(err) : localErrorMessage(err as ApiError, $localize`The code could not be checked. Try again.`));
    } finally {
      this.submitting.set(false);
    }
  }
}

function passkeyError(err: unknown): string | null {
  // the browser says the same whether the user cancelled, the time ran out or no passkey was found
  if (err instanceof DOMException) return $localize`The passkey was not used. Try again, or choose another way.`;
  return localErrorMessage(err as ApiError, $localize`The passkey could not be checked. Try again.`, {
    SECOND_FACTOR_INVALID: $localize`The passkey was not accepted. Try again, or choose another way.`,
  });
}
