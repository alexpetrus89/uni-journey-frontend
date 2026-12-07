import { Routes } from '@angular/router';

export const STUDY_PLAN_ROUTES: Routes = [
  {
    path: 'read',
    title: $localize`Study plan`,
    loadComponent: () => import('./pages/study-plan/study-plan.page').then((m) => m.StudyPlanPage),
  },
  // the swap now happens on the plan itself
  { path: 'change', redirectTo: 'read' },
  { path: 'success', redirectTo: 'read' },
  { path: '', pathMatch: 'full', redirectTo: 'read' },
];
