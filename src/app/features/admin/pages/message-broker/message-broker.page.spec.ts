import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { MessageBrokerStatus } from '../../models/message-broker.model';
import { MessageBrokerPage } from './message-broker.page';

describe('MessageBrokerPage', () => {
  async function render(status: MessageBrokerStatus) {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(MessageBrokerPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/system/websocket').flush(status);
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const relay: MessageBrokerStatus = {
    broker: 'relay', brokerAvailable: true, relayAddress: 'localhost:61613/unijourney', stompConnections: 4, connectedUsers: 3,
  };

  it('shows the relay state and links to the RabbitMQ console', async () => {
    const page = await render(relay);

    expect(page.textContent).toContain('Connected to RabbitMQ');
    expect(page.textContent).toContain('localhost:61613/unijourney');
    expect(page.querySelector('a.btn--primary')?.getAttribute('href')).toBe('/observability/rabbitmq/');
    expect(page.querySelector('a[href="/observability/rabbitmq/#/connections"]')).not.toBeNull();
  });

  it('says notifications are not real-time when RabbitMQ is down', async () => {
    const page = await render({ ...relay, brokerAvailable: false });

    expect(page.querySelector('.state')?.getAttribute('data-state')).toBe('down');
    expect(page.textContent).toContain('Nothing is lost');
  });

  it('has no console with the in-memory broker', async () => {
    const page = await render({ broker: 'simple', brokerAvailable: true, relayAddress: null, stompConnections: 0, connectedUsers: 1 });

    expect(page.textContent).toContain('RabbitMQ is not used');
    expect(page.querySelector('a.btn--primary')).toBeNull();
  });
});
