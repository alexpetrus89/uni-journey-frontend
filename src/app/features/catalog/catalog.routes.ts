import { Routes } from '@angular/router';

export const CATALOG_ROUTES: Routes = [
  {
    path: '',
    title: $localize`Degree courses`,
    loadComponent: () => import('./pages/catalog/catalog.page').then((m) => m.CatalogPage),
  },
  {
    path: 'curriculum/:degreeCourseName',
    title: $localize`Curriculum`,
    loadComponent: () => import('./pages/curriculum/curriculum.page').then((m) => m.CurriculumPage),
  },
];
