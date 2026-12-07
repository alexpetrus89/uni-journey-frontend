import { HttpBackend, HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API } from '../../config/api-endpoints';

export interface ClientErrorReport {
  readonly kind: 'error' | 'http';
  readonly message: string;
  readonly stack?: string;
  readonly status?: number;
  readonly traceId?: string;
}

/** At most this many reports per page load: a broken page must not flood the server. */
const MAX_REPORTS = 20;
/** The same message is reported once per minute. */
const DEDUPE_MS = 60_000;

/**
 * Sends browser errors to the backend (POST /api/v1/client-errors), which logs them to Loki.
 * Fire and forget: a report that fails is dropped silently, and it bypasses the interceptors so
 * reporting can never trigger another report.
 */
@Injectable({ providedIn: 'root' })
export class ClientErrorReporter {
  // HttpBackend skips the interceptors (no error handling loop); XSRF is added by hand below
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly lastSent = new Map<string, number>();
  private sent = 0;

  report(report: ClientErrorReport): void {
    const key = `${report.kind}:${report.message}`;
    const now = Date.now();
    if (this.sent >= MAX_REPORTS || now - (this.lastSent.get(key) ?? -Infinity) < DEDUPE_MS) return;
    this.sent++;
    this.lastSent.set(key, now);

    const body = {
      kind: report.kind,
      message: report.message.slice(0, 500),
      stack: report.stack?.slice(0, 4000),
      status: report.status,
      traceId: report.traceId?.slice(0, 64),
      url: location.pathname.slice(0, 300), // no query string or fragment: they may hold tokens
    };
    const xsrf = readCookie('XSRF-TOKEN');
    this.http
      .post(API.clientErrors, body, { headers: xsrf ? { 'X-XSRF-TOKEN': xsrf } : {} })
      .subscribe({ error: () => undefined });
  }
}

function readCookie(name: string): string | undefined {
  const match = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.substring(name.length + 1)) : undefined;
}
