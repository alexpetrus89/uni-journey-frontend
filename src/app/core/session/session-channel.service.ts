import { inject, Injectable, DestroyRef } from '@angular/core';

/**
 * Tells the other tabs of the browser that the session changed (sign-in, role switch, sign-out).
 * They share the session cookie but each keeps its own copy of the user, which would go stale.
 * The message carries no data: each tab asks the backend, the only authority, what is true now.
 * Without BroadcastChannel nothing is sent and a stale tab corrects itself at its first 401 or 403.
 */
@Injectable({ providedIn: 'root' })
export class SessionChannel {
  private readonly channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('unijourney-session');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  announce(): void {
    this.channel?.postMessage('changed');
  }

  /** Called when ANOTHER tab changed the session (a tab does not hear itself). */
  onChange(listener: () => void): void {
    if (this.channel) this.channel.onmessage = listener;
  }
}
