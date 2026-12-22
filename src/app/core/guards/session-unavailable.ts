import { RedirectCommand, Router } from '@angular/router';

export const SESSION_UNAVAILABLE_URL = '/session-unavailable';

/**
 * Where a guard sends a page when the backend could not say who is signed in: neither the sign-in
 * page (the user may well be signed in) nor the page itself. The address bar keeps the page.
 */
export function sessionUnavailable(router: Router, returnUrl: string): RedirectCommand {
  return new RedirectCommand(
    router.createUrlTree([SESSION_UNAVAILABLE_URL], { queryParams: { returnUrl } }),
    { skipLocationChange: true },
  );
}
