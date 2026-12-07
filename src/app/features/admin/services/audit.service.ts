import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalCollection, toPage } from '../../../core/hal/hal.model';
import { AuditEvent, AuditFilters } from '../models/audit.model';

export interface AuditPage {
  readonly content: readonly AuditEvent[];
  readonly totalElements: number;
}

/** Audit trail search for administrators. */
@Injectable({ providedIn: 'root' })
export class AuditService {
  private readonly http = inject(HttpClient);

  search(filters: AuditFilters, page: number, size: number): Observable<AuditPage> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filters.actor.trim()) params = params.set('actor', filters.actor.trim());
    if (filters.action) params = params.set('action', filters.action);
    if (filters.outcome) params = params.set('outcome', filters.outcome);
    // whole local days: from the start of "from" to the end of "to"
    if (filters.from) params = params.set('from', new Date(`${filters.from}T00:00:00`).toISOString());
    if (filters.to) {
      const end = new Date(`${filters.to}T00:00:00`);
      end.setDate(end.getDate() + 1);
      params = params.set('to', end.toISOString());
    }
    return this.http.get<HalCollection<AuditEvent>>(API.auditEvents, { params }).pipe(
      map((c) => toPage(c, 'auditEvents')),
      map((p) => ({ content: p.items, totalElements: p.page.totalElements })),
    );
  }

  /** Actions recorded so far, for the filter. */
  actions(): Observable<readonly string[]> {
    return this.http.get<string[]>(`${API.auditEvents}/actions`);
  }
}
