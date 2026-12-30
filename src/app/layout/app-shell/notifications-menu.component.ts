import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { NotificationStore } from '../../core/notifications/notification.store';

/** Bell with the unread count; opens the list, where each notification can be dismissed. */
@Component({
  selector: 'app-notifications-menu',
  imports: [CdkOverlayOrigin, CdkConnectedOverlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button class="btn btn--ghost btn--icon bell" type="button" cdkOverlayOrigin #origin="cdkOverlayOrigin"
            aria-haspopup="dialog" [attr.aria-expanded]="open()" (click)="open.set(!open())"
            [attr.aria-label]="store.unread() ? store.unread() + ' unread notifications' : 'Notifications'">
      <i class="fa-solid fa-bell" aria-hidden="true"></i>
      @if (store.unread()) { <span class="count" aria-hidden="true">{{ store.unread() }}</span> }
    </button>
    <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open()"
                 [cdkConnectedOverlayPositions]="positions" (overlayOutsideClick)="open.set(false)" (detach)="open.set(false)">
      <section i18n-aria-label class="panel menu" role="dialog" aria-label="Notifications">
        <header><h2 i18n>Notifications</h2></header>
        @if (store.items().length === 0) {
          <p i18n class="muted">You're up to date.</p>
        } @else {
          <ul class="list">
            @for (n of store.items(); track n.id) {
              <li>
                <span>{{ n.message }}</span>
                <button i18n class="btn btn--sm" type="button" (click)="store.markAsRead(n)">Dismiss</button>
              </li>
            }
          </ul>
        }
      </section>
    </ng-template>
  `,
  styles: `
    .bell { position: relative; }
    .count { position: absolute; top: 2px; right: 0; min-width: 1.1rem; height: 1.1rem; padding: 0 4px; border-radius: var(--radius-pill);
             background: var(--color-primary); color: var(--color-on-primary); font-size: 0.7rem; font-weight: 700; line-height: 1.1rem; }
    .menu { width: min(24rem, calc(100vw - 2rem)); max-height: 26rem; overflow-y: auto; box-shadow: var(--shadow-overlay); margin-top: var(--space-2); }
    .list li span { font-size: var(--text-sm); }
  `,
})
export class NotificationsMenuComponent {
  protected readonly store = inject(NotificationStore);
  protected readonly open = signal(false);
  protected readonly positions: ConnectedPosition[] = [{ originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top' }];
}
