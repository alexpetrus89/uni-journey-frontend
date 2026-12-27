import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';

import { ToastService } from '../../../shared/services/toast.service';

/**
 * The recovery codes, the only time they can be read. "Continue" opens after the user says that
 * they are saved: without them a lost phone needs the super admin, or the server itself.
 */
@Component({
  selector: 'app-recovery-codes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="stack">
      <h2 i18n class="flush" id="codes-title">Save your recovery codes</h2>
      <p i18n class="flush">If you lose the phone or the passkey, each code signs you in once in its place. They are shown only now: keep them away from this computer, printed or in a password manager.</p>
      <ol class="codes" aria-labelledby="codes-title">
        @for (code of codes(); track code) { <li class="code">{{ code }}</li> }
      </ol>
      <div class="cluster">
        <button class="btn" type="button" (click)="copy()"><i class="fa-solid fa-copy" aria-hidden="true"></i> <ng-container i18n>Copy</ng-container></button>
        <button class="btn" type="button" (click)="download()"><i class="fa-solid fa-download" aria-hidden="true"></i> <ng-container i18n>Download</ng-container></button>
      </div>
      <label class="check"><input type="checkbox" [checked]="saved()" (change)="saved.set($any($event.target).checked)" /> <ng-container i18n>I have saved the codes</ng-container></label>
      <div><button i18n class="btn btn--primary" type="button" [disabled]="!saved()" (click)="done.emit()">Continue</button></div>
    </div>
  `,
  styles: `
    .flush { margin: 0; }
    .codes {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: var(--space-2) var(--space-5);
      margin: 0; padding: var(--space-4) var(--space-4) var(--space-4) var(--space-6);
      background: var(--color-surface-sunken); border-radius: var(--radius-md);
    }
  `,
})
export class RecoveryCodesComponent {
  private readonly toast = inject(ToastService);

  readonly codes = input.required<readonly string[]>();
  readonly done = output<void>();

  protected readonly saved = signal(false);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.codes().join('\n'));
      this.toast.success($localize`Codes copied.`);
    } catch {
      this.toast.error($localize`The codes could not be copied: select them, or download the file.`);
    }
  }

  protected download(): void {
    const text = `${$localize`UniJourney recovery codes (each works once)`}\n\n${this.codes().join('\n')}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'unijourney-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  }
}
