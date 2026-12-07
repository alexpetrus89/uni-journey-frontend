/** GET /api/v1/system/websocket: state of the WebSocket (STOMP) broker. */
export interface MessageBrokerStatus {
  /** relay = RabbitMQ; simple = in-memory broker of a single backend instance. */
  readonly broker: 'relay' | 'simple';
  /** relay: the backend's system connection to RabbitMQ is up. */
  readonly brokerAvailable: boolean;
  /** host:port/vhost, null with the simple broker. */
  readonly relayAddress: string | null;
  /** Connections this backend instance keeps open to RabbitMQ (one per browser session + 1). */
  readonly stompConnections: number;
  /** Users with an open WebSocket, on every instance. */
  readonly connectedUsers: number;
}

/** RabbitMQ management UI, behind nginx (administrators only). */
export const RABBITMQ_CONSOLE = '/observability/rabbitmq/';
