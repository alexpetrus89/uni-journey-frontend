import { HalResource } from '../../../core/hal/hal.model';

/** An IP blocked by too many failed sign-ins (GET /api/v1/auth/blocked-ips). */
export interface BlockedIp extends HalResource {
  readonly ip: string;
  /** When the block expires on its own (ISO instant). */
  readonly blockedUntil: string;
}

export const BlockedIpRels = {
  UNBLOCK: 'unblock', // POST, no body
} as const;
