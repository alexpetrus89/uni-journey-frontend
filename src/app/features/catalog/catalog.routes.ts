import { Routes } from '@angular/router';

export const CATALOG_ROUTES: Routes = [
  {
    path: '',
    title: 'Degree courses',
    loadComponent: () => import('./pages/catalog/catalog.page').then((m) => m.CatalogPage),
  },
  {
    path: 'curriculum/:degreeCourseName',
    title: 'Curriculum',
    loadComponent: () => import('./pages/curriculum/curriculum.page').then((m) => m.CurriculumPage),
  },
];
