import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../../core/session/session.store';
import { EmptyStateComponent } from '../ui/empty-state.component';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page--narrow">
      <ui-empty-state i18n-title i18n-text icon="fa-compass" title="This page doesn't exist"
                      text="The address may be mistyped, or the page has moved.">
        <a i18n class="btn btn--primary" [routerLink]="session.home()">Go to your home page</a>
      </ui-empty-state>
    </div>
  `,
})
export class NotFoundComponent {
  protected readonly session = inject(SessionStore);
}
