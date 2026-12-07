import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'admin-home' },
  {
    path: 'admin-home',
    loadComponent: () => import('./pages/admin-home/admin-home.page').then(m => m.AdminHomePage),
    title: 'Admin home',
  },
  {
    path: 'audit',
    loadComponent: () => import('./pages/audit-log/audit-log.page').then(m => m.AuditLogPage),
    title: 'Audit log',
  },
  {
    path: 'monitoring',
    loadComponent: () => import('./pages/monitoring/monitoring.page').then(m => m.MonitoringPage),
    title: 'Monitoring',
  },
  {
    path: 'users/new',
    loadComponent: () => import('./pages/user-new/admin-user-new.page').then(m => m.AdminUserNewPage),
    title: 'New staff account',
  },
  {
    path: 'locked-accounts',
    loadComponent: () => import('./pages/locked-accounts/locked-accounts.page').then(m => m.LockedAccountsPage),
    title: 'Locked accounts',
  },
  {
    path: 'accounts/:id',
    loadComponent: () => import('./pages/account-detail/account-detail.page').then(m => m.AccountDetailPage),
    title: 'Account',
  },
  {
    path: 'users/:kind',
    loadComponent: () => import('./pages/user-list/admin-user-list.page').then(m => m.AdminUserListPage),
    title: 'Accounts',
  },
];
