/** A notification for the logged-in user (GET /notification/read/all and WebSocket topics). */
export interface UserNotification {
  readonly id: number;
  readonly type: string;
  readonly message: string;
  readonly read: boolean;
}

/** Body of a live notification on the WebSocket topics: the delivery id wraps the notification. */
export interface NotificationDeliveryMessage {
  readonly deliveryId: string;
  readonly notification: UserNotification;
}
