import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { SecondFactorFormComponent } from './second-factor-form.component';

@Component({
  selector: 'app-step-up-dialog',
  imports: [SecondFactorFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 i18n id="step-up-title">Confirm it is you</h2>
    <p i18n>This action needs a new verification code, because the last one is too old.</p>
    <app-second-factor-form (proved)="ref.close(true)">
      <button i18n class="btn btn--ghost" type="button" (click)="ref.close(false)">Cancel</button>
    </app-second-factor-form>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-4); width: min(28rem, calc(100vw - 2rem)); padding: var(--space-5);
            background: var(--color-surface); border-radius: var(--radius-lg); box-shadow: var(--shadow-overlay); }
    h2 { font-size: var(--text-xl); }
    p { margin: 0; }
  `,
})
export class StepUpDialogComponent {
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
}
