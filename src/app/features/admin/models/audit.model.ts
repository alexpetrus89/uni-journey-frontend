import { HalResource } from '../../../core/hal/hal.model';
import { PROFILE_ROLES } from './account.model';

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

/** The actions the backend records: its audited commands, the sign-ins and the locks. */
const ACTION_LABEL: Readonly<Record<string, string>> = {
  SIGN_IN: $localize`:audit action|:Sign in`,
  ACCOUNT_LOCKED: $localize`Account locked`,
  ACCEPT_GRADE: $localize`Accept grade`,
  ADD_ACCOUNT_PROFILE: $localize`Add account profile`,
  ADD_MY_PROFESSOR_PROFILE: $localize`Add my professor profile`,
  ADD_MY_STUDENT_PROFILE: $localize`Add my student profile`,
  ADD_NOTICE: $localize`Add notice of the university`,
  ADD_PREREQUISITE: $localize`Add prerequisite`,
  ASSIGN_PROFESSOR: $localize`Assign professor to course`,
  BOOK_APPEAL: $localize`Book exam`,
  CANCEL_APPEAL_BOOKING: $localize`Cancel exam booking`,
  CONFIRM_TOTP_SETUP: $localize`Set up authenticator app`,
  CREATE_APPEAL: $localize`Schedule exam`,
  CREATE_PROFESSOR_ACCOUNT: $localize`Create professor account`,
  CREATE_PROFESSOR_INVITATION: $localize`Invite professor`,
  CHANGE_INSTITUTION_LOGO: $localize`Change logo of the university`,
  ADD_REGULATION: $localize`Add regulation`,
  CHANGE_NOTICE: $localize`Change notice of the university`,
  CHANGE_REGULATION: $localize`Change regulation`,
  DELETE_ADMIN: $localize`Remove administrator`,
  DELETE_APPEAL: $localize`Delete exam session`,
  DELETE_NOTICE: $localize`Delete notice of the university`,
  DELETE_REGULATION: $localize`Delete regulation`,
  DELETE_PROFESSOR: $localize`Remove professor`,
  DELETE_STUDENT: $localize`Remove student`,
  ENROLL_IN_DEGREE_COURSE: $localize`Enroll in degree course`,
  GRADUATE_STUDENT: $localize`Award degree`,
  RECORD_OUTCOME: $localize`Record exam result`,
  REGISTER_ADMIN: $localize`Create administrator account`,
  REGISTER_INVITED_PROFESSOR: $localize`Register invited professor`,
  REGISTER_STUDENT: $localize`Register student`,
  REMOVE_ACCOUNT_PROFILE: $localize`Remove account profile`,
  REGISTER_PASSKEY: $localize`Add passkey`,
  REMOVE_INSTITUTION_LOGO: $localize`Remove logo of the university`,
  REMOVE_PASSKEY: $localize`Remove passkey`,
  REMOVE_PREREQUISITE: $localize`Remove prerequisite`,
  REMOVE_TOTP: $localize`Remove authenticator app`,
  REPLACE_RECOVERY_CODES: $localize`Replace recovery codes`,
  RESET_PASSWORD: $localize`Reset password`,
  RESET_SECOND_FACTOR: $localize`Reset two-step verification`,
  RESOLVE_OUTCOME: $localize`Accept or refuse grade`,
  RESTART_APPLICATION: $localize`Restart server`,
  SEND_PASSWORD_RESET: $localize`Request password reset`,
  RESET_ACCOUNT_PASSWORD: $localize`Reset account password`,
  SET_ACCOUNT_PASSWORD: $localize`Set account password`,
  SHUTDOWN_APPLICATION: $localize`Stop server`,
  START_TOTP_SETUP: $localize`Start authenticator app setup`,
  SWAP_COURSE: $localize`Replace course`,
  UNASSIGN_PROFESSOR: $localize`Remove professor from course`,
  UNBLOCK_IP: $localize`:audit action|:Unblock IP`,
  UNLOCK_ACCOUNT: $localize`:audit action|:Unlock account`,
  UPDATE_ADMIN_PERMISSIONS: $localize`Change administrator permissions`,
  UPDATE_INSTITUTION: $localize`Change profile of the university`,
  VERIFY_PASSKEY: $localize`Second step with a passkey`,
  VERIFY_SECOND_FACTOR: $localize`Second sign-in step`,
  UPDATE_MY_CONTACT_DETAILS: $localize`Change contact details`,
};

const TARGET_LABEL: Readonly<Record<string, string>> = {
  ACCOUNT: $localize`account`,
  APPEAL: $localize`exam session`,
  APPLICATION: $localize`server`,
  COURSE: $localize`course`,
  INSTITUTION: $localize`university`,
  INVITATION: $localize`invitation`,
  IP: $localize`IP address`,
  NOTICE: $localize`notice`,
  OUTCOME: $localize`exam result`,
  PASSWORD_RESET: $localize`password reset`,
  REGULATION: $localize`regulation`,
  STUDENT: $localize`student`,
  STUDY_PLAN: $localize`study plan`,
};

/** An action in words; one this version doesn't know is spelled out: NEW_ACTION -> "New action". */
export function actionLabel(action: string): string {
  return ACTION_LABEL[action] ?? sentence(action);
}

/** What the action was done on. */
export function targetLabel(type: string): string {
  return TARGET_LABEL[type] ?? type.toLowerCase().replaceAll('_', ' ');
}

/** The role the actor was using. */
export function actorRoleLabel(role: string): string {
  return PROFILE_ROLES.find((r) => r.role === role)?.label ?? role.toLowerCase();
}

function sentence(code: string): string {
  const words = code.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
