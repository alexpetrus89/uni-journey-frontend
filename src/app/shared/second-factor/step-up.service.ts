import { Dialog } from '@angular/cdk/dialog';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StepUpDialogComponent } from './step-up-dialog.component';

/** Asks again for the second factor before a critical action (step-up authentication). */
@Injectable({ providedIn: 'root' })
export class StepUpService {
  private readonly dialog = inject(Dialog);
  private pending: Promise<boolean> | null = null;

  /** True when the code was accepted. Requests refused together share one dialog. */
  ask(): Promise<boolean> {
    this.pending ??= firstValueFrom(this.dialog.open<boolean>(StepUpDialogComponent, { backdropClass: 'ui-backdrop', ariaLabelledBy: 'step-up-title', ariaModal: true }).closed)
      .then((proved) => proved === true)
      .finally(() => (this.pending = null));
    return this.pending;
  }
}
