import { Routes } from '@angular/router';

import { adminPermissionGuard } from '../../core/guards/admin-permission.guard';
import { AdminRequirement } from '../../core/session/admin-access.model';

/** Who may list each kind of account: the admins are the super admin's. */
const KIND_REQUIREMENT: Readonly<Record<string, AdminRequirement>> = {
  students: 'STUDENTS',
  professors: 'PROFESSORS',
  admins: 'SUPER',
};

export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin-home' },
  {
    path: 'admin-home',
    loadComponent: () => import('./pages/admin-home/admin-home.page').then(m => m.AdminHomePage),
    title: $localize`Admin home`,
  },
  {
    path: 'audit',
    canActivate: [adminPermissionGuard('AUDIT_LOG')],
    loadComponent: () => import('./pages/audit-log/audit-log.page').then(m => m.AuditLogPage),
    title: $localize`Audit log`,
  },
  {
    path: 'monitoring',
    canActivate: [adminPermissionGuard('MONITORING')],
    loadComponent: () => import('./pages/monitoring/monitoring.page').then(m => m.MonitoringPage),
    title: $localize`Monitoring`,
  },
  {
    path: 'users/new',
    canActivate: [adminPermissionGuard(() => ['ACCOUNT_CREATION', 'SUPER'])],
    loadComponent: () => import('./pages/user-new/admin-user-new.page').then(m => m.AdminUserNewPage),
    title: $localize`New staff account`,
  },
  {
    path: 'external-degrees',
    canActivate: [adminPermissionGuard('STUDENTS')],
    loadComponent: () => import('./pages/external-degrees/external-degrees.page').then(m => m.ExternalDegreesPage),
    title: $localize`Degrees of other universities`,
  },
  {
    path: 'locked-accounts',
    canActivate: [adminPermissionGuard('ACCOUNTS')],
    loadComponent: () => import('./pages/locked-accounts/locked-accounts.page').then(m => m.LockedAccountsPage),
    title: $localize`Locked accounts`,
  },
  {
    path: 'courses',
    canActivate: [adminPermissionGuard('PROFESSORS')],
    loadComponent: () => import('./pages/course-assignments/course-assignments.page').then(m => m.CourseAssignmentsPage),
    title: $localize`Course management`,
  },
  {
    path: 'prerequisites',
    canActivate: [adminPermissionGuard('PREREQUISITES')],
    loadComponent: () => import('./pages/prerequisites/prerequisites.page').then(m => m.PrerequisitesPage),
    title: $localize`Prerequisites`,
  },
  {
    path: 'institution',
    canActivate: [adminPermissionGuard('INSTITUTION')],
    loadComponent: () => import('./pages/institution/institution.page').then(m => m.InstitutionPage),
    title: $localize`University profile`,
  },
  {
    path: 'regulations',
    canActivate: [adminPermissionGuard('REGULATIONS')],
    loadComponent: () => import('./pages/regulations/regulations.page').then(m => m.RegulationsPage),
    title: $localize`Regulations`,
  },
  {
    path: 'message-broker',
    canActivate: [adminPermissionGuard('MESSAGE_BROKER')],
    loadComponent: () => import('./pages/message-broker/message-broker.page').then(m => m.MessageBrokerPage),
    title: $localize`Message broker`,
  },
  {
    path: 'server',
    canActivate: [adminPermissionGuard('SERVER')],
    loadComponent: () => import('./pages/server/server.page').then(m => m.ServerPage),
    title: $localize`Server`,
  },
  {
    path: 'vault',
    canActivate: [adminPermissionGuard('SUPER')],
    loadComponent: () => import('./pages/vault/vault.page').then(m => m.VaultPage),
    title: $localize`Secrets (Vault)`,
  },
  {
    path: 'blocked-ips',
    canActivate: [adminPermissionGuard('BLOCKED_IPS')],
    loadComponent: () => import('./pages/blocked-ips/blocked-ips.page').then(m => m.BlockedIpsPage),
    title: $localize`Blocked IPs`,
  },
  {
    path: 'accounts/:id',
    canActivate: [adminPermissionGuard('ACCOUNTS')],
    loadComponent: () => import('./pages/account-detail/account-detail.page').then(m => m.AccountDetailPage),
    title: $localize`Account`,
  },
  {
    path: 'admins/:id/permissions',
    canActivate: [adminPermissionGuard('SUPER')],
    loadComponent: () => import('./pages/admin-permissions/admin-permissions.page').then(m => m.AdminPermissionsPage),
    title: $localize`Administrator permissions`,
  },
  {
    path: 'users/:kind',
    canActivate: [adminPermissionGuard((route) => KIND_REQUIREMENT[route.paramMap.get('kind') ?? ''] ?? 'STUDENTS')],
    loadComponent: () => import('./pages/user-list/admin-user-list.page').then(m => m.AdminUserListPage),
    title: $localize`Accounts`,
  },
];
