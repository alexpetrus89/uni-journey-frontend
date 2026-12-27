import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { needsSecondFactor, SECOND_FACTOR_URL } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { sessionUnavailable } from './session-unavailable';

/**
 * /choose-role: signed-in accounts that must pick a role or that hold several roles (to switch).
 * Visitors go to /login; an account that is only administrator proves its second factor (nginx sends
 * here whoever is refused by the monitoring tools); single-role accounts have nothing to choose and go home.
 */
export const roleChoiceGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(SessionStore);
  const user = await session.load();
  if (session.unknown()) return sessionUnavailable(router, state.url);
  if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  if (needsSecondFactor(user)) {
    const returnUrl = router.parseUrl(state.url).queryParams['returnUrl'] as string | undefined;
    return router.createUrlTree([SECOND_FACTOR_URL], { queryParams: returnUrl ? { returnUrl } : {} });
  }
  return user.activeRole === null || user.roles.length > 1 ? true : router.parseUrl(session.home());
};
