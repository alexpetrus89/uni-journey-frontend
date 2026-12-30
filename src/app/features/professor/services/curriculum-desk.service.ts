import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalResource, Rels } from '../../../core/hal/hal.model';
import { CurriculumDesk, CurriculumDraft, DraftContent, PublishedCurriculum } from '../models/curriculum-desk.model';

export interface NewDraft {
  readonly name: string;
  /** Id of the curriculum to start from, null to start from nothing. */
  readonly copyOf: string | null;
}

/** /api/v1/teaching/curricula: the curricula of a degree course, for the professor who looks after them. */
@Injectable({ providedIn: 'root' })
export class CurriculumDeskService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  desk(degreeCourse: string): Observable<CurriculumDesk> {
    return this.http.get<CurriculumDesk>(API.teaching.curricula, { params: new HttpParams().set('degreeCourse', degreeCourse) });
  }

  draft(id: string): Observable<CurriculumDraft> {
    return this.http.get<CurriculumDraft>(`${API.teaching.curricula}/${encodeURIComponent(id)}/draft`);
  }

  create(desk: CurriculumDesk, draft: NewDraft): Observable<CurriculumDraft> {
    return this.hal.follow<CurriculumDraft>(desk, Rels.CREATE_DRAFT, 'POST', { degreeCourse: desk.degreeCourse, ...draft });
  }

  /** The draft that changes a published curriculum: the one already open, or a new one. */
  revise(curriculum: PublishedCurriculum): Observable<CurriculumDraft> {
    return this.hal.follow<CurriculumDraft>(curriculum, Rels.REVISE, 'POST');
  }

  /** On top of the version of `draft`: 409 when somebody saved meanwhile. */
  save(draft: CurriculumDraft, content: DraftContent): Observable<CurriculumDraft> {
    return this.hal.follow<CurriculumDraft>(draft, Rels.SAVE, 'PUT', { version: draft.version, ...content });
  }

  publish(draft: CurriculumDraft): Observable<CurriculumDesk> {
    return this.hal.follow<CurriculumDesk>(draft, Rels.PUBLISH, 'POST', { version: draft.version });
  }

  discard(draft: HalResource): Observable<void> {
    return this.hal.follow<void>(draft, Rels.DELETE, 'DELETE');
  }

  retire(curriculum: PublishedCurriculum): Observable<CurriculumDesk> {
    return this.hal.follow<CurriculumDesk>(curriculum, Rels.RETIRE, 'PUT');
  }

  offerAgain(curriculum: PublishedCurriculum): Observable<CurriculumDesk> {
    return this.hal.follow<CurriculumDesk>(curriculum, Rels.OFFER, 'DELETE');
  }
}
