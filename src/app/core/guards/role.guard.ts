import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { map, Observable } from 'rxjs';
import { AuthService } from '../services/auth/auth.service';

export type AppRole = 'ROLE_ADMIN' | 'ROLE_PROFESSOR' | 'ROLE_STUDENT';

/**
 * Allows navigation only when the authenticated user has one of the given roles.
 * Not authenticated → /login; authenticated with another role → /home.
 * The backend still enforces authorization: this guard only avoids showing
 * pages whose API calls would fail with 403.
 */
export function roleGuard(...roles: AppRole[]): CanActivateFn {
  return (): Observable<boolean | UrlTree> => {
    const router = inject(Router);
    return inject(AuthService).getUserProfile().pipe(
      map(profile => {
        if (!profile) return router.parseUrl('/login');
        return roles.includes(profile.role as AppRole) ? true : router.parseUrl('/home');
      })
    );
  };
}
