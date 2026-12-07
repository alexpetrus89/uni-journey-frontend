import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { RABBITMQ_CONSOLE } from '../../models/message-broker.model';
import { MessageBrokerService } from '../../services/message-broker.service';

/**
 * /user_admin/message-broker: state of the WebSocket broker as the backend sees it, and the way
 * into the RabbitMQ console (served by nginx at /observability/rabbitmq/, administrators only).
 */
@Component({
  selector: 'app-message-broker',
  imports: [PageHeaderComponent, LoadingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './message-broker.page.html',
  styleUrl: './message-broker.page.scss',
})
export class MessageBrokerPage {
  private readonly service = inject(MessageBrokerService);

  protected readonly status = rxResource({ stream: () => this.service.status() });
  protected readonly console = RABBITMQ_CONSOLE;

  protected refresh(): void {
    this.status.reload();
  }
}
