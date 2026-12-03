import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../session/session.store';

/**
 * /choose-role: signed-in accounts that must pick a role or that hold several roles (to switch).
 * Visitors go to /login; single-role accounts have nothing to choose and go home.
 */
export const roleChoiceGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(SessionStore);
  const user = await session.load();
  if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  return user.activeRole === null || user.roles.length > 1 ? true : router.parseUrl(session.home());
};
