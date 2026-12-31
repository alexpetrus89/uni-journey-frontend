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
  {
    path: 'curricula',
    loadComponent: () => import('./pages/curricula/curricula.page').then(m => m.CurriculaPage),
    title: $localize`Curricula`,
  },
  {
    path: 'curricula/:id',
    loadComponent: () => import('./pages/curriculum-editor/curriculum-editor.page').then(m => m.CurriculumEditorPage),
    title: $localize`Write a curriculum`,
  },
  {
    path: 'degree-changes',
    loadComponent: () => import('../requests/pages/evaluations/evaluations.page').then(m => m.EvaluationsPage),
    title: $localize`Changes of degree course`,
  },
  {
    path: 'degree-changes/:id',
    loadComponent: () => import('../requests/pages/evaluation/evaluation.page').then(m => m.EvaluationPage),
    title: $localize`Evaluate a request`,
  },
  {
    path: 'credit-recognitions',
    loadComponent: () => import('../requests/pages/credit-recognitions/credit-recognitions.page').then(m => m.CreditRecognitionsPage),
    title: $localize`Credits already earned`,
  },
  {
    path: 'credit-recognitions/:id',
    loadComponent: () => import('../requests/pages/credit-recognition/credit-recognition.page').then(m => m.CreditRecognitionPage),
    title: $localize`Evaluate the credits already earned`,
  },
];
