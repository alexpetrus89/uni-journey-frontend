import { computed, inject, Injectable, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

const NAMES = ['token', 'invitation'] as const;

/**
 * The e-mail links (activation, password, invitation) carry their code in the URL fragment,
 * /reset-password#token=…: the browser sends neither the fragment nor a Referer holding it, so the
 * code reaches no server and no access log until the page posts it.
 *
 * A guard that sends the visitor to sign in first must not move the code into ?returnUrl=, which is
 * sent: the fragment waits here, in memory, for the page the visitor comes back to.
 */
@Injectable({ providedIn: 'root' })
export class OneTimeLink {
  private waiting: string | null = null;

  /** The part of an in-app URL that may travel as ?returnUrl=; a code in its fragment is set aside. */
  returnUrl(url: string): string {
    const [path, fragment] = url.split('#', 2);
    if (!NAMES.some((name) => new URLSearchParams(fragment).has(name))) return url;
    this.waiting = fragment;
    return path;
  }

  /** The fragment set aside, given back once. */
  take(): string | null {
    const fragment = this.waiting;
    this.waiting = null;
    return fragment;
  }
}

/** The code named `name` in the link that opened this page. Call it from a routed component's field. */
export function oneTimeCode(name: (typeof NAMES)[number]): Signal<string | undefined> {
  const route = inject(ActivatedRoute);
  const waiting = inject(OneTimeLink).take();
  const fragment = toSignal(route.fragment, { initialValue: null });
  // links e-mailed before the code moved to the fragment (they last 7 days at most): remove in 2027
  const query = toSignal(route.queryParamMap);
  const from = (value: string | null) => new URLSearchParams(value ?? '').get(name);
  return computed(() => from(fragment()) ?? from(waiting) ?? query()?.get(name) ?? undefined);
}
