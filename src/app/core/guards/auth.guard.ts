import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../session/session.store';

/** Any authenticated user; otherwise /login, remembering where the user was going. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const user = await inject(SessionStore).load();
  return user ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
