import { ErrorHandler, inject, Injectable } from '@angular/core';

import { ClientErrorReporter } from './client-error-reporter.service';

/**
 * Uncaught errors (component code, promises, window errors forwarded by
 * provideBrowserGlobalErrorListeners) are logged to the console as before and reported.
 */
@Injectable()
export class ReportingErrorHandler extends ErrorHandler {
  private readonly reporter = inject(ClientErrorReporter);

  override handleError(error: unknown): void {
    super.handleError(error);
    const err = error instanceof Error ? error : new Error(String(error));
    this.reporter.report({ kind: 'error', message: `${err.name}: ${err.message}`, stack: err.stack });
  }
}
