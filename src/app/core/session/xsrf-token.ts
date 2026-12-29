import { HttpXsrfTokenExtractor } from '@angular/common/http';
import { Injectable } from '@angular/core';

/** The backend's names for the cookie, the current one first; the second is for a backend not updated yet. */
const COOKIES = ['__Host-XSRF-TOKEN', 'XSRF-TOKEN'];

/** The CSRF token in the cookie, null without one. */
export function xsrfToken(cookies = document.cookie): string | null {
  const all = new Map(cookies.split('; ').map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)] as const));
  const name = COOKIES.find((candidate) => all.get(candidate));
  return name ? decodeURIComponent(all.get(name)!) : null;
}

@Injectable()
export class CookieXsrfTokenExtractor implements HttpXsrfTokenExtractor {
  getToken(): string | null {
    return xsrfToken();
  }
}
