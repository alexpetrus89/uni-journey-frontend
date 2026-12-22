import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';

import { SessionChannel } from './session-channel.service';
import { SessionStore } from './session.store';

/** Brings this tab in line when another tab signs in, signs out or switches role. */
@Injectable({ providedIn: 'root' })
export class SessionSync {
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly channel = inject(SessionChannel);

  start(): void {
    this.channel.onChange(() => void this.align());
  }

  private async align(): Promise<void> {
    const before = this.session.user();
    const after = await this.session.refresh();
    if (before?.username === after?.username && before?.activeRole === after?.activeRole) return;

    if (before && after && before.username !== after.username) {
      // another person: nothing loaded for the previous one may stay in memory or on screen
      this.document.location.reload();
      return;
    }
    // the guards decide again about the page on screen: stay, sign in, or the new role's home
    await this.router.navigateByUrl(this.router.url, { onSameUrlNavigation: 'reload' });
  }
}
