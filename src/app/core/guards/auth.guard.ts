import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { OneTimeLink } from '../routing/one-time-link';
import { SessionStore } from '../session/session.store';
import { sessionUnavailable } from './session-unavailable';

/** Any authenticated user; otherwise /login, remembering where the user was going. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const router = inject(Router);
  const session = inject(SessionStore);
  const link = inject(OneTimeLink);
  const user = await session.load();
  if (session.unknown()) return sessionUnavailable(router, state.url);
  return user ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: link.returnUrl(state.url) } });
};
