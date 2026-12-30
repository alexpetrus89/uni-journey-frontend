import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { roleChoiceGuard } from './core/guards/role-choice.guard';
import { roleGuard } from './core/guards/role.guard';
import { secondFactorGuard } from './core/guards/second-factor.guard';

/**
 * Top-level routes. The role homes (/user_student/student-home, ...) are where the backend
 * redirects after login, so those URLs must not change.
 * Guarded routes run their guards at every navigation, also to the same URL: SessionSync relies on
 * it when another tab signs out or switches role (the guards read the session already loaded).
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  {
    path: 'home',
    title: $localize`Home`,
    loadComponent: () => import('./features/home/pages/home/home.page').then((m) => m.HomePage),
  },
  {
    path: 'login',
    title: $localize`Sign in`,
    canActivate: [guestGuard],
    runGuardsAndResolvers: 'always',
    loadComponent: () => import('./features/login/pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registration',
    title: $localize`Create account`,
    canActivate: [guestGuard],
    runGuardsAndResolvers: 'always',
    loadComponent: () =>
      import('./features/registration/pages/registration/registration.page').then((m) => m.RegistrationPage),
  },
  {
    path: 'activate-account',
    title: $localize`Activate your account`,
    loadComponent: () =>
      import('./features/registration/pages/activate-account/activate-account.page').then((m) => m.ActivateAccountPage),
  },
  {
    path: 'forgot-password',
    title: $localize`Reset your password`,
    loadComponent: () =>
      import('./features/password/pages/forgot-password/forgot-password.page').then((m) => m.ForgotPasswordPage),
  },
  {
    path: 'reset-password',
    title: $localize`Choose a new password`,
    loadComponent: () =>
      import('./features/password/pages/reset-password/reset-password.page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'catalog',
    loadChildren: () => import('./features/catalog/catalog.routes').then((m) => m.CATALOG_ROUTES),
  },

  // ---------- any signed-in account (one account, many profiles) ----------
  {
    path: 'choose-role',
    title: $localize`Choose a role`,
    canActivate: [roleChoiceGuard],
    runGuardsAndResolvers: 'always',
    loadComponent: () => import('./features/account/pages/choose-role/choose-role.page').then((m) => m.ChooseRolePage),
  },
  {
    path: 'second-factor',
    title: $localize`Two-step verification`,
    canActivate: [secondFactorGuard],
    runGuardsAndResolvers: 'always',
    loadComponent: () => import('./features/account/pages/second-factor/second-factor.page').then((m) => m.SecondFactorPage),
  },
  {
    path: 'account',
    canActivate: [authGuard],
    runGuardsAndResolvers: 'always',
    loadChildren: () => import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
  },

  // ---------- student ----------
  {
    path: 'user_student',
    canActivate: [roleGuard('ROLE_STUDENT')],
    runGuardsAndResolvers: 'always',
    children: [
      {
        path: 'student-home',
        title: $localize`Overview`,
        loadComponent: () => import('./features/student/pages/home/student-home.page').then((m) => m.StudentHomePage),
      },
      {
        path: 'careers',
        title: $localize`Careers`,
        loadComponent: () => import('./features/careers/pages/careers/careers.page').then((m) => m.CareersPage),
      },
      {
        path: 'requests',
        title: $localize`My requests`,
        loadComponent: () => import('./features/requests/pages/my-requests/my-requests.page').then((m) => m.MyRequestsPage),
      },
      {
        path: 'requests/degree-change',
        title: $localize`Change of degree course`,
        loadComponent: () => import('./features/requests/pages/degree-change-form/degree-change-form.page').then((m) => m.DegreeChangeFormPage),
      },
      {
        path: 'requests/degree-change/:id',
        title: $localize`Change of degree course`,
        loadComponent: () => import('./features/requests/pages/degree-change-form/degree-change-form.page').then((m) => m.DegreeChangeFormPage),
      },
      {
        path: 'examinations',
        loadChildren: () => import('./features/examinations/examinations.routes').then((m) => m.EXAMINATIONS_ROUTES),
      },
    ],
  },
  {
    path: 'study_plan',
    canActivate: [roleGuard('ROLE_STUDENT')],
    runGuardsAndResolvers: 'always',
    loadChildren: () => import('./features/study_plan/study_plan.routes').then((m) => m.STUDY_PLAN_ROUTES),
  },
  { path: 'examinations', redirectTo: 'user_student/examinations' },
  { path: 'examinations/:rest', redirectTo: 'user_student/examinations/:rest' },

  // ---------- professor ----------
  {
    path: 'user_professor',
    canActivate: [roleGuard('ROLE_PROFESSOR')],
    runGuardsAndResolvers: 'always',
    loadChildren: () => import('./features/professor/professor.routes').then((m) => m.PROFESSOR_ROUTES),
  },

  // ---------- admin ----------
  {
    path: 'user_admin',
    canActivate: [roleGuard('ROLE_ADMIN')],
    runGuardsAndResolvers: 'always',
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // shown by the guards in place of a page, without changing the address (sessionUnavailable)
  {
    path: 'session-unavailable',
    title: $localize`Session not available`,
    loadComponent: () =>
      import('./shared/session-unavailable/session-unavailable.component').then((m) => m.SessionUnavailableComponent),
  },
  {
    path: '**',
    title: $localize`Page not found`,
    loadComponent: () => import('./shared/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
