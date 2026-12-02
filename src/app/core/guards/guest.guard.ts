import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../session/session.store';

/** Sign-in and registration pages are for visitors: signed-in users go to their own home. */
export const guestGuard: CanActivateFn = async () => {
  const session = inject(SessionStore);
  const user = await session.load();
  return user ? inject(Router).parseUrl(session.home()) : true;
};
