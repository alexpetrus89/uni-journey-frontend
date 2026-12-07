import { Routes } from '@angular/router';

export const PROFESSOR_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'professor-home' },
  {
    path: 'professor-home',
    loadComponent: () =>
      import('./pages/professor-home/professor-home.page').then(m => m.ProfessorHomePage),
    title: $localize`Professor home`,
  },
  {
    path: 'appeals',
    loadComponent: () =>
      import('./pages/appeals/professor-appeals.page').then(m => m.ProfessorAppealsPage),
    title: $localize`Exam appeals`,
  },
  {
    path: 'appeals/:id',
    loadComponent: () =>
      import('./pages/appeal-results/appeal-results.page').then(m => m.AppealResultsPage),
    title: $localize`Appeal report`,
  },
];
