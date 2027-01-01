/** Panels of the admin area (backend AdminPermission). */
export type AdminPermission =
  | 'STUDENTS'
  | 'PROFESSORS'
  | 'PREREQUISITES'
  | 'INSTITUTION'
  | 'REGULATIONS'
  | 'ACCOUNT_CREATION'
  | 'ACCOUNTS'
  | 'BLOCKED_IPS'
  | 'AUDIT_LOG'
  | 'MONITORING'
  | 'MESSAGE_BROKER'
  | 'SERVER';

/** A permission, or 'SUPER' for what only the super admin does (admins, Vault). */
export type AdminRequirement = AdminPermission | 'SUPER';

/** GET /api/v1/me/admin-access (backend AdminAccessView). */
export interface AdminAccess {
  readonly accountId: string | null;
  readonly superAdmin: boolean;
  readonly permissions: readonly AdminPermission[];
  readonly superAdminAccountId: string | null;
}

export const NO_ADMIN_ACCESS: AdminAccess = { accountId: null, superAdmin: false, permissions: [], superAdminAccountId: null };

export function allows(access: AdminAccess | null, requirement: AdminRequirement): boolean {
  if (!access) return false;
  if (access.superAdmin) return true;
  return requirement !== 'SUPER' && access.permissions.includes(requirement);
}

/** The panels, in the order the forms list them, with what each one opens. */
export const ADMIN_PANELS: readonly { readonly permission: AdminPermission; readonly label: string; readonly hint: string }[] = [
  { permission: 'STUDENTS', label: $localize`Students`, hint: $localize`List, careers, graduation, removal` },
  { permission: 'PROFESSORS', label: $localize`Professors`, hint: $localize`List, removal and the courses they teach` },
  { permission: 'PREREQUISITES', label: $localize`Prerequisites`, hint: $localize`Which exams come before which others` },
  { permission: 'INSTITUTION', label: $localize`University profile`, hint: $localize`Name, logo, contacts, colour and notices` },
  { permission: 'REGULATIONS', label: $localize`Regulations`, hint: $localize`Limits, thresholds and calendar, from an academic year on` },
  { permission: 'ACCOUNT_CREATION', label: $localize`Account creation`, hint: $localize`New professors and students, invitations` },
  { permission: 'ACCOUNTS', label: $localize`Accounts`, hint: $localize`Profiles, locked accounts, passwords` },
  { permission: 'BLOCKED_IPS', label: $localize`Blocked IPs`, hint: $localize`Unblock addresses` },
  { permission: 'AUDIT_LOG', label: $localize`Audit log`, hint: $localize`Who did what` },
  { permission: 'MONITORING', label: $localize`Monitoring`, hint: $localize`Grafana, Prometheus, Kafka UI, RabbitMQ UI` },
  { permission: 'MESSAGE_BROKER', label: $localize`Message broker`, hint: $localize`WebSocket broker status` },
  { permission: 'SERVER', label: $localize`Server`, hint: $localize`Restart and shutdown (with the PIN)` },
];
