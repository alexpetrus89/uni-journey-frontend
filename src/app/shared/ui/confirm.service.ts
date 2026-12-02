import { Dialog } from '@angular/cdk/dialog';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ConfirmDialogComponent, ConfirmOptions } from './confirm-dialog.component';

/** Accessible replacement for window.confirm (focus trap, Escape, labelled dialog). */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialog = inject(Dialog);

  async confirm(options: ConfirmOptions): Promise<boolean> {
    const ref = this.dialog.open<boolean>(ConfirmDialogComponent, { data: options, backdropClass: 'ui-backdrop' });
    return (await firstValueFrom(ref.closed)) === true;
  }
}
