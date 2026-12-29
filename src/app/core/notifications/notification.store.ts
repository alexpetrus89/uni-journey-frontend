import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import type { Client, IMessage } from '@stomp/stompjs';

import { API } from '../config/api-endpoints';
import { WS_ENDPOINT, WS_TOPICS } from '../config/api-websockets';
import { NotificationDeliveryMessage, UserNotification } from './notification.model';

/** WebSocket close code "policy violation" (RFC 6455): LiveConnectionGuard in the backend. */
const SESSION_ENDED = 1008;

/**
 * Unread notifications of the logged-in user: loaded once, then kept up to date over STOMP.
 * Every user subscribes to every topic: the backend sends each event only to its recipient.
 */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly http = inject(HttpClient);

  private client: Client | null = null;
  private readonly listeners = new Set<(notification: UserNotification) => void>();

  readonly items = signal<readonly UserNotification[]>([]);
  readonly unread = computed(() => this.items().length);

  private connecting = false;
  private connectedBefore = false;

  /** Loads the unread notifications and opens the live connection (idempotent). */
  connect(): void {
    if (this.client || this.connecting) return;
    this.connecting = true;

    this.load();

    // STOMP is loaded only for signed-in users, outside the initial bundle. The backend endpoint
    // is a SockJS one: browsers with WebSocket use its raw transport at <endpoint>/websocket.
    void import('@stomp/stompjs').then((stomp) => {
      this.connecting = false;
      const client = new stomp.Client({
        brokerURL: webSocketUrl(`${WS_ENDPOINT}/websocket`),
        reconnectDelay: 5000,
        onWebSocketClose: (event: CloseEvent) => this.closed(event.code),
        onConnect: () => {
          Object.values(WS_TOPICS).forEach((topic) => client.subscribe(topic, (m) => this.receive(m)));
          this.connected();
        },
      });
      this.client = client;
      client.activate();
    });
  }

  disconnect(): void {
    this.connecting = false;
    this.connectedBefore = false;
    void this.client?.deactivate();
    this.client = null;
    this.items.set([]);
  }

  /** Called for every live notification (the shell shows a toast). Returns an unsubscribe function. */
  onReceive(listener: (notification: UserNotification) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  markAsRead(notification: UserNotification): void {
    this.http.post<void>(`${API.notification.notification}/${notification.id}/read`, null).subscribe({
      next: () => this.items.update((list) => list.filter((n) => n.id !== notification.id)),
    });
  }

  private load(): void {
    this.http.get<UserNotification[]>(API.notification.read_all).subscribe({
      next: (list) => this.items.set(list),
      // those already shown stay: the backend may be away for a moment
      error: () => undefined,
    });
  }

  /**
   * After a break (a new version going live, the network) the list is asked again: what arrived in the
   * meantime was sent to nobody. Not at the first connection, which `connect` has just loaded it for.
   */
  private connected(): void {
    if (this.connectedBefore) this.load();
    this.connectedBefore = true;
  }

  /**
   * The backend closes a connection whose session has ended. Any request tells which case it is: a 401
   * leads to the sign-in page (error interceptor), an answer means that the session only changed its id
   * and the client reconnects by itself.
   */
  private closed(code: number): void {
    if (code === SESSION_ENDED && this.client) this.load();
  }

  private receive(message: IMessage): void {
    const { notification } = JSON.parse(message.body) as NotificationDeliveryMessage;
    if (!notification?.message) return;
    // a notification already loaded over REST (or redelivered by a retry) is shown once
    this.items.update((list) => [notification, ...list.filter((n) => n.id !== notification.id)]);
    this.listeners.forEach((listener) => listener(notification));
  }
}

/** Absolute ws:// or wss:// URL of a same-origin path (through the dev proxy / nginx). */
function webSocketUrl(path: string): string {
  const { protocol, host } = globalThis.location;
  return `${protocol === 'https:' ? 'wss' : 'ws'}://${host}${path}`;
}
