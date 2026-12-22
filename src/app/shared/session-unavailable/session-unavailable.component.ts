import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { safeReturnUrl } from '../../core/routing/safe-return-url';
import { EmptyStateComponent } from '../ui/empty-state.component';

/** The backend could not say who is signed in: try again, without pretending the user signed out. */
@Component({
  selector: 'app-session-unavailable',
  imports: [EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page--narrow">
      <ui-empty-state i18n-title i18n-text icon="fa-plug-circle-exclamation" title="We couldn't check your session"
                      text="The server didn't answer as expected: you may still be signed in. Try again in a moment.">
        <button i18n class="btn btn--primary" type="button" (click)="retry()">Try again</button>
      </ui-empty-state>
    </div>
  `,
})
export class SessionUnavailableComponent {
  private readonly router = inject(Router);

  /** The page the user asked for; its guard asks the backend again. */
  readonly returnUrl = input<string>();

  protected retry(): void {
    void this.router.navigateByUrl(safeReturnUrl(this.returnUrl()) ?? '/home', { onSameUrlNavigation: 'reload' });
  }
}
