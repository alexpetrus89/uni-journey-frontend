import { HttpClient, provideHttpClient, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { ApplicationConfig, ErrorHandler, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { routes } from './app.routes';
import { API } from './core/config/api-endpoints';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { ReportingErrorHandler } from './core/services/error/reporting-error-handler';
import { AppTitleStrategy } from './core/routing/app-title.strategy';
import { SessionStore } from './core/session/session.store';

/**
 * Before the first render: obtain the XSRF-TOKEN cookie (otherwise the very first POST, e.g. the
 * login, goes out without the X-XSRF-TOKEN header and is rejected) and find out who is signed in,
 * so the shell starts in the right layout.
 */
function bootstrapSession(): Promise<unknown> {
  const http = inject(HttpClient);
  const session = inject(SessionStore);
  return Promise.all([
    firstValueFrom(http.get(API.csrf.csrf)).catch(() => undefined),
    session.load(),
  ]);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // uncaught errors also go to the backend logs (Loki)
    { provide: ErrorHandler, useClass: ReportingErrorHandler },
    provideZonelessChangeDetection(),
    provideHttpClient(
      withInterceptors([errorInterceptor]),
      // Angular's XSRF support: reads XSRF-TOKEN, sends X-XSRF-TOKEN on mutating requests to relative URLs
      withXsrfConfiguration({ cookieName: 'XSRF-TOKEN', headerName: 'X-XSRF-TOKEN' }),
    ),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    provideAppInitializer(bootstrapSession),
  ],
};
