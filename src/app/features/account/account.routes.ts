import { Routes } from '@angular/router';

/** /account/...: self-service pages of the signed-in account, whatever role is active. */
export const ACCOUNT_ROUTES: Routes = [
  {
    path: 'details',
    title: 'My account',
    loadComponent: () => import('./pages/my-account/my-account.page').then((m) => m.MyAccountPage),
  },
  {
    path: 'become-student',
    title: 'Become a student',
    loadComponent: () => import('./pages/become-student/become-student.page').then((m) => m.BecomeStudentPage),
  },
  {
    path: 'professor-invitation',
    title: 'Professor invitation',
    loadComponent: () => import('./pages/professor-invitation/professor-invitation.page').then((m) => m.ProfessorInvitationPage),
  },
];
