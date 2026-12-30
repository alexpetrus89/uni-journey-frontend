import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';

import { API } from '../config/api-endpoints';
import { embedded, HalCollection } from '../hal/hal.model';
import { HANDLES_ERRORS_LOCALLY } from '../interceptors/error-context';
import { Duty, HeldDuty } from './professor-duty.model';
import { SessionStore } from './session.store';

/**
 * The duties of the signed-in professor, for the menu and the pages that need one. Only a hint for the UI: the
 * backend checks the duty at every request. Loaded when the session acts as professor, empty otherwise.
 */
@Injectable({ providedIn: 'root' })
export class ProfessorDutiesStore {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionStore);

  private readonly resource = rxResource({
    params: () => {
      const user = this.session.user();
      return user?.activeRole === 'ROLE_PROFESSOR' ? user.username : undefined;
    },
    stream: () => this.http
      .get<HalCollection<HeldDuty>>(API.teaching.duties, { context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true) })
      .pipe(map((c) => embedded(c, 'duties'))),
  });

  readonly duties = computed(() => (this.resource.hasValue() ? this.resource.value() : []));
  readonly loading = this.resource.isLoading;
  readonly failed = computed(() => this.resource.error() !== undefined);

  holds(duty: Duty): boolean {
    return this.duties().some((held) => held.duty === duty);
  }

  /** The administrators may have changed them since the sign-in. */
  reload(): void {
    this.resource.reload();
  }
}
