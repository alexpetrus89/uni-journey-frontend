import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalResource, Rels } from '../../../core/hal/hal.model';
import { DeclaredDegree, ExternalDegree } from '../../../shared/external-degree/external-degree.model';

/** What the student declared, null for who holds a bachelor of this university. Link: `edit` (PUT) until it is verified. */
export interface MyExternalDegree extends HalResource {
  readonly declaration: DeclaredDegree | null;
}

/** The bachelor's degree of another university the logged-in student declared. */
@Injectable({ providedIn: 'root' })
export class ExternalDegreeService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  mine(): Observable<MyExternalDegree> {
    return this.http.get<MyExternalDegree>(API.externalDegree);
  }

  /** Follows `edit`: the administration checks it again. */
  correct(current: MyExternalDegree, degree: ExternalDegree): Observable<MyExternalDegree> {
    return this.hal.follow<MyExternalDegree>(current, Rels.EDIT, 'PUT', degree);
  }
}
