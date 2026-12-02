import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AppRole } from '../session/session.model';
import { SessionStore } from '../session/session.store';

/**
 * Only users with one of the roles. Not authenticated → /login; another role → its own home.
 * The backend still enforces authorization: this guard only avoids pages that would get 403s.
 */
export function roleGuard(...roles: AppRole[]): CanActivateFn {
  return async (_route, state) => {
    const router = inject(Router);
    const session = inject(SessionStore);
    const user = await session.load();
    if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    return roles.includes(user.role) ? true : router.parseUrl(session.home());
  };
}
