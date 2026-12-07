import { HalResource } from '../../../core/hal/hal.model';

/** One record of the audit trail (GET /api/v1/audit-events, `_embedded.auditEvents`). */
export interface AuditEvent extends HalResource {
  readonly id: string;
  readonly occurredAt: string;
  /** Who acted; null for the system or an anonymous caller (public flows). */
  readonly actor: string | null;
  readonly actorRole: string | null;
  /** UNLOCK_ACCOUNT, SIGN_IN, BOOK_APPEAL, ... */
  readonly action: string;
  readonly targetType: string | null;
  readonly targetId: string | null;
  readonly outcome: 'SUCCESS' | 'FAILURE';
  readonly errorCode: string | null;
  readonly clientIp: string | null;
  readonly details: Readonly<Record<string, string>>;
}

export interface AuditFilters {
  readonly actor: string;
  readonly action: string;
  readonly outcome: '' | 'SUCCESS' | 'FAILURE';
  /** yyyy-MM-dd, local day; empty for no bound. */
  readonly from: string;
  readonly to: string;
}

export const NO_AUDIT_FILTERS: AuditFilters = { actor: '', action: '', outcome: '', from: '', to: '' };

/** UNLOCK_ACCOUNT -> "Unlock account". */
export function actionLabel(action: string): string {
  const words = action.toLowerCase().split('_');
  return words.length ? [words[0].charAt(0).toUpperCase() + words[0].slice(1), ...words.slice(1)].join(' ') : action;
}
