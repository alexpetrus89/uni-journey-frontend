import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection, Rels } from '../../../core/hal/hal.model';
import { Regulation, RegulationForm } from '../models/regulation.model';

/** /api/v1/regulations (admin). Every change answers with all of them. */
@Injectable({ providedIn: 'root' })
export class RegulationService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  all(): Observable<HalCollection<Regulation>> {
    return this.http.get<HalCollection<Regulation>>(API.admin.regulations);
  }

  add(all: HalCollection<Regulation>, form: RegulationForm): Observable<HalCollection<Regulation>> {
    return this.hal.follow(all, Rels.ADD_REGULATION, 'POST', form);
  }

  change(regulation: Regulation, form: RegulationForm): Observable<HalCollection<Regulation>> {
    return this.hal.follow(regulation, Rels.EDIT, 'PUT', { ...form, version: regulation.version });
  }

  delete(regulation: Regulation): Observable<HalCollection<Regulation>> {
    return this.hal.follow(regulation, Rels.DELETE, 'DELETE');
  }
}
