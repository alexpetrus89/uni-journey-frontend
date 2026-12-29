import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { IMessage } from '@stomp/stompjs';

import { API } from '../config/api-endpoints';
import { UserNotification } from './notification.model';
import { NotificationStore } from './notification.store';

const notification: UserNotification = { id: 7, type: 'APPEAL_BOOKED', message: 'Appeal booked', read: false };

/** A STOMP frame as the backend sends it: the delivery id wraps the notification. */
function frame(body: unknown): IMessage {
  return { body: JSON.stringify(body) } as IMessage;
}

function receive(store: NotificationStore, message: IMessage): void {
  (store as unknown as { receive(m: IMessage): void }).receive(message);
}

describe('NotificationStore', () => {
  let store: NotificationStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    store = TestBed.inject(NotificationStore);
  });

  it('unwraps the notification from the delivery message', () => {
    const received: UserNotification[] = [];
    store.onReceive((n) => received.push(n));

    receive(store, frame({ deliveryId: 'd-1', notification }));

    expect(store.items()).toEqual([notification]);
    expect(store.unread()).toBe(1);
    expect(received).toEqual([notification]);
  });

  it('shows a notification already loaded or redelivered only once', () => {
    store.items.set([notification]);

    receive(store, frame({ deliveryId: 'd-2', notification }));

    expect(store.items()).toEqual([notification]);
  });

  it('ignores a message without a notification', () => {
    receive(store, frame({ deliveryId: 'd-3' }));

    expect(store.items()).toEqual([]);
  });

  it('asks the backend who is signed in when the connection is closed because the session ended', () => {
    const http = TestBed.inject(HttpTestingController);
    const internals = store as unknown as { client: unknown; closed(code: number): void };
    internals.client = {};

    internals.closed(1006); // network trouble: the client reconnects, nothing to ask
    http.expectNone(API.notification.read_all);

    internals.closed(1008);
    http.expectOne(API.notification.read_all).flush([notification]);
    expect(store.items()).toEqual([notification]);
  });

  it('asks for the list again when the live connection comes back, not at the first one', () => {
    const http = TestBed.inject(HttpTestingController);
    const internals = store as unknown as { connected(): void };

    internals.connected();
    http.expectNone(API.notification.read_all);

    internals.connected(); // after a break: what arrived in between is only in the list
    http.expectOne(API.notification.read_all).flush([notification]);
    expect(store.items()).toEqual([notification]);
  });

  it('keeps the notifications already shown when the list cannot be read', () => {
    const http = TestBed.inject(HttpTestingController);
    const internals = store as unknown as { connected(): void };
    store.items.set([notification]);

    internals.connected();
    internals.connected();
    http.expectOne(API.notification.read_all).flush(null, { status: 503, statusText: 'Service Unavailable' });

    expect(store.items()).toEqual([notification]);
  });
});
