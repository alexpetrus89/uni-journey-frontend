import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin-home' },
  {
    path: 'admin-home',
    loadComponent: () => import('./pages/admin-home/admin-home.page').then(m => m.AdminHomePage),
    title: $localize`Admin home`,
  },
  {
    path: 'audit',
    loadComponent: () => import('./pages/audit-log/audit-log.page').then(m => m.AuditLogPage),
    title: $localize`Audit log`,
  },
  {
    path: 'monitoring',
    loadComponent: () => import('./pages/monitoring/monitoring.page').then(m => m.MonitoringPage),
    title: $localize`Monitoring`,
  },
  {
    path: 'users/new',
    loadComponent: () => import('./pages/user-new/admin-user-new.page').then(m => m.AdminUserNewPage),
    title: $localize`New staff account`,
  },
  {
    path: 'locked-accounts',
    loadComponent: () => import('./pages/locked-accounts/locked-accounts.page').then(m => m.LockedAccountsPage),
    title: $localize`Locked accounts`,
  },
  {
    path: 'message-broker',
    loadComponent: () => import('./pages/message-broker/message-broker.page').then(m => m.MessageBrokerPage),
    title: $localize`Message broker`,
  },
  {
    path: 'server',
    loadComponent: () => import('./pages/server/server.page').then(m => m.ServerPage),
    title: $localize`Server`,
  },
  {
    path: 'blocked-ips',
    loadComponent: () => import('./pages/blocked-ips/blocked-ips.page').then(m => m.BlockedIpsPage),
    title: $localize`Blocked IPs`,
  },
  {
    path: 'accounts/:id',
    loadComponent: () => import('./pages/account-detail/account-detail.page').then(m => m.AccountDetailPage),
    title: $localize`Account`,
  },
  {
    path: 'users/:kind',
    loadComponent: () => import('./pages/user-list/admin-user-list.page').then(m => m.AdminUserListPage),
    title: $localize`Accounts`,
  },
];
