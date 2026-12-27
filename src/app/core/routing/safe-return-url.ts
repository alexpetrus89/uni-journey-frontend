import { CHOOSE_ROLE_URL, SECOND_FACTOR_URL } from '../session/session.model';

/**
 * A ?returnUrl worth following: only paths inside the app, never a full URL or a protocol-relative
 * one (open redirect), and never back to sign-in, to the second
 * factor or to the role choice.
 */
export function safeReturnUrl(url: string | undefined | null): string | null {
  return url && url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/login') && !url.startsWith(CHOOSE_ROLE_URL)
    && !url.startsWith(SECOND_FACTOR_URL)
    ? url
    : null;
}
