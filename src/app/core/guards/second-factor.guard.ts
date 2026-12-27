import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { secondFactorFirst } from '../session/session.model';
import { SessionStore } from '../session/session.store';
import { sessionUnavailable } from './session-unavailable';

/**
 * /second-factor: administrators who must set up or prove their second factor. Visitors sign in
 * first; whoever has nothing to prove goes home (the factor is managed from "My account").
 */
export const secondFactorGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(SessionStore);
  const user = await session.load();
  if (session.unknown()) return sessionUnavailable(router, state.url);
  if (!user) return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  return secondFactorFirst(user, 'ROLE_ADMIN') ? true : router.parseUrl(session.home());
};
