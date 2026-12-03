import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../session/session.store';

/** Sign-in and registration pages are for visitors: signed-in users go to their home (or choose a role). */
export const guestGuard: CanActivateFn = async () => {
  const router = inject(Router); // before the first await: inject() needs the injection context
  const session = inject(SessionStore);
  const user = await session.load();
  return user ? router.parseUrl(session.home()) : true;
};
