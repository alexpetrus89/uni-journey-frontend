import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';

import { AdminRequirement, allows } from '../session/admin-access.model';
import { AdminAccessStore } from '../session/admin-access.store';

export const ADMIN_HOME = '/user_admin/admin-home';

/**
 * Admin pages the admin's permissions do not open go back to the admin home (the backend would
 * answer 403 anyway). The requirement may depend on the route, e.g. the kind of account listed.
 */
export function adminPermissionGuard(
  requirement: AdminRequirement | ((route: ActivatedRouteSnapshot) => AdminRequirement | readonly AdminRequirement[]),
): CanActivateFn {
  return async (route) => {
    const router = inject(Router);
    const access = await inject(AdminAccessStore).load();
    const needed = typeof requirement === 'function' ? requirement(route) : requirement;
    const anyOf = Array.isArray(needed) ? needed : [needed as AdminRequirement];
    return anyOf.some((r) => allows(access, r)) ? true : router.parseUrl(ADMIN_HOME);
  };
}
