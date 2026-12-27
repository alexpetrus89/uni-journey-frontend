import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AppRole, CHOOSE_ROLE_URL, needsRoleChoice, needsSecondFactor, SECOND_FACTOR_URL } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { sessionUnavailable } from './session-unavailable';

/**
 * Only users whose ACTIVE role is one of the roles. Not authenticated → /login; signed in without
 * an active role → /choose-role, or /second-factor for an administrator; another active role → its own home (holding the role is not
 * enough: the user switches first). The backend still enforces authorization: this guard only
 * avoids pages that would get 403s.
 */
export function roleGuard(...roles: AppRole[]): CanActivateFn {
  return async (_route, state) => {
    const router = inject(Router);
    const session = inject(SessionStore);
    const user = await session.load();
    if (session.unknown()) return sessionUnavailable(router, state.url);
    if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
    if (needsSecondFactor(user)) return router.createUrlTree([SECOND_FACTOR_URL], { queryParams: { returnUrl: state.url } });
    if (needsRoleChoice(user)) return router.createUrlTree([CHOOSE_ROLE_URL], { queryParams: { returnUrl: state.url } });
    return user.activeRole !== null && roles.includes(user.activeRole) ? true : router.parseUrl(session.home());
  };
}
