import { Routes } from '@angular/router';

export const EXAMINATIONS_ROUTES: Routes = [
  // the sidebar replaces the old exam menu
  { path: '', pathMatch: 'full', redirectTo: 'booklet' },
  {
    path: 'booklet',
    loadComponent: () =>
      import('./pages/booklet/booklet.component').then((m) => m.BookletComponent),
    title: $localize`Booklet`,
  },
  {
    path: 'appeals/available',
    loadComponent: () =>
      import('./pages/appeals-available/appeals-available.component').then(
        (m) => m.AppealsAvailableComponent,
      ),
    title: $localize`Book an exam`,
  },
  {
    path: 'appeals/booked',
    loadComponent: () =>
      import('./pages/appeals-booked/appeals-booked.component').then(
        (m) => m.AppealsBookedComponent,
      ),
    title: $localize`My bookings`,
  },
  {
    path: 'outcomes',
    loadComponent: () =>
      import('./pages/outcomes-list/outcomes-list.component').then(
        (m) => m.OutcomesListComponent,
      ),
    title: $localize`Results`,
  },
  {
    path: 'outcomes/:id',
    loadComponent: () =>
      import('./pages/outcome-detail/outcome-detail.component').then(
        (m) => m.OutcomeDetailComponent,
      ),
    title: $localize`Result`,
  },
];
