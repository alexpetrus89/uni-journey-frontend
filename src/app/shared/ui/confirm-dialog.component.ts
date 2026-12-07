import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

export interface ConfirmOptions {
  readonly title: string;
  readonly message: string;
  /** Verb of the action, e.g. "Delete appeal". */
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  readonly danger?: boolean;
}

@Component({
  selector: 'ui-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'alertdialog', '[attr.aria-labelledby]': '"confirm-title"', '[attr.aria-describedby]': '"confirm-message"' },
  template: `
    <h2 id="confirm-title">{{ data.title }}</h2>
    <p id="confirm-message">{{ data.message }}</p>
    <div class="form-actions">
      <button class="btn" type="button" (click)="ref.close(false)">{{ cancelLabel }}</button>
      <button class="btn" type="button" cdkFocusInitial [class.btn--primary]="!data.danger" [class.btn--danger]="data.danger"
              (click)="ref.close(true)">{{ data.confirmLabel }}</button>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: var(--space-4); width: min(28rem, calc(100vw - 2rem)); padding: var(--space-5);
            background: var(--color-surface); border-radius: var(--radius-lg); box-shadow: var(--shadow-overlay); }
    h2 { font-size: var(--text-xl); }
    .form-actions { justify-content: flex-end; }
  `,
})
export class ConfirmDialogComponent {
  protected readonly data = inject<ConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly cancelLabel = this.data.cancelLabel ?? $localize`Cancel`;
}
