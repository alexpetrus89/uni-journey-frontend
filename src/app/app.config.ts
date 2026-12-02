import { ApplicationConfig, provideZoneChangeDetection, inject, provideAppInitializer } from '@angular/core';
import { HttpClient, provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { routes } from './app.routes';
import { errorInterceptor } from './core/interceptors/error.interceptor';

/**
 * Primes the XSRF-TOKEN cookie before the app becomes interactive.
 *
 * Without this, the very first state-changing request in a fresh browser
 * session (e.g. login) has no XSRF-TOKEN cookie yet: Angular's built-in XSRF support only
 * attaches X-XSRF-TOKEN when the cookie already exists, so the request goes
 * out with no CSRF header and Spring Security rejects it (401/403). The
 * failed request's response sets the cookie as a side effect, which is why
 * a retry then works. Fetching /api/v1/csrf once at startup avoids that
 * first-attempt failure entirely.
 */
function primeCsrfToken(http: HttpClient): () => Promise<unknown> {
  return () =>
    firstValueFrom(http.get('/api/v1/csrf', { withCredentials: true })).catch(() => undefined);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideHttpClient(
      withInterceptors([errorInterceptor]),
      // XSRF nativo di Angular: legge il cookie XSRF-TOKEN e invia X-XSRF-TOKEN su POST/PUT/PATCH/DELETE
      // verso URL relativi (tutte le API passano da environment.apiBaseUrl = '/api/v1').
      withXsrfConfiguration({
        cookieName: 'XSRF-TOKEN',
        headerName: 'X-XSRF-TOKEN'
      })
    ),
    provideRouter(routes),
    provideAppInitializer(() => {
        const initializerFn = (primeCsrfToken)(inject(HttpClient));
        return initializerFn();
      })
  ]
};
