import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { actionUnavailable, HalClient } from '../../../core/hal/hal-client.service';
import { embedded, HalCollection, linkPath, Rels } from '../../../core/hal/hal.model';
import { saveFile } from '../../../shared/save-file';
import { Attachment, DegreeChange, DegreeChangeForm, DegreeChanges, Destination } from '../models/degree-change.model';

/** The student's requests to change degree course. Every change answers with the request as it is now. */
@Injectable({ providedIn: 'root' })
export class DegreeChangesService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  mine(): Observable<DegreeChanges> {
    return this.http.get<HalCollection<DegreeChange>>(API.degreeChanges.mine).pipe(
      map((collection) => ({ items: embedded(collection, 'requests'), _links: collection._links ?? {} })));
  }

  destinations(): Observable<readonly Destination[]> {
    return this.http.get<readonly Destination[]>(API.degreeChanges.destinations);
  }

  draft(requests: DegreeChanges, form: DegreeChangeForm): Observable<DegreeChange> {
    return this.hal.follow(requests, Rels.REQUEST_CHANGE, 'POST', form);
  }

  edit(request: DegreeChange, form: DegreeChangeForm): Observable<DegreeChange> {
    return this.hal.follow(request, Rels.EDIT, 'PUT', form);
  }

  submit(request: DegreeChange): Observable<DegreeChange> {
    return this.hal.follow(request, Rels.SUBMIT, 'POST');
  }

  confirm(request: DegreeChange): Observable<DegreeChange> {
    return this.hal.follow(request, Rels.CONFIRM, 'POST');
  }

  withdraw(request: DegreeChange): Observable<DegreeChange> {
    return this.hal.follow(request, Rels.WITHDRAW_REQUEST, 'POST');
  }

  delete(request: DegreeChange): Observable<unknown> {
    return this.hal.follow(request, Rels.DELETE, 'DELETE');
  }

  attach(request: DegreeChange, file: File): Observable<DegreeChange> {
    const body = new FormData();
    body.append('file', file);
    return this.hal.follow(request, Rels.ATTACH, 'POST', body);
  }

  detach(attachment: Attachment): Observable<DegreeChange> {
    return this.hal.follow(attachment, Rels.DELETE, 'DELETE');
  }

  download(attachment: Attachment): Observable<void> {
    const path = linkPath(attachment, Rels.SELF);
    if (!path) return throwError(() => actionUnavailable(Rels.SELF));
    return this.http.get(path, { responseType: 'blob' }).pipe(map((blob) => saveFile(blob, attachment.fileName)));
  }
}
