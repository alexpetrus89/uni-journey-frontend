import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HANDLES_ERRORS_LOCALLY } from '../../../core/interceptors/error-context';

/**
 * Stops the backend instance (POST /api/v1/system/restart | shutdown, administrators only) and
 * tells when it answers again. A restart is an exit with code 75: whoever supervises the process
 * starts it again (Docker's restart policy); under start.ps1 nobody does.
 */
@Injectable({ providedIn: 'root' })
export class ServerControlService {
  private readonly http = inject(HttpClient);

  restart(): Promise<string> {
    return this.post(API.system.restart);
  }

  shutdown(): Promise<string> {
    return this.post(API.system.shutdown);
  }

  /**
   * Whether the backend answers. Plain fetch on purpose: while it is down every attempt fails, and
   * through HttpClient each failure would raise the "cannot reach the server" banner and a client
   * error report.
   */
  async isUp(): Promise<boolean> {
    try {
      const response = await fetch(API.csrf.csrf, { credentials: 'same-origin', cache: 'no-store' });
      return response.ok;
    } catch {
      return false;
    }
  }

  private post(url: string): Promise<string> {
    return firstValueFrom(this.http.post(url, null, {
      responseType: 'text',
      context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true),
    }));
  }
}
