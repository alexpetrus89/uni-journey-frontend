import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection, Rels } from '../../../core/hal/hal.model';
import { InstitutionForm, InstitutionSettings, Notice, NoticeForm } from '../models/institution-settings.model';

/** /api/v1/institution-settings (admin). A change answers with what is there now: the profile, or all the notices. */
@Injectable({ providedIn: 'root' })
export class InstitutionSettingsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  settings(): Observable<InstitutionSettings> {
    return this.http.get<InstitutionSettings>(API.admin.institution);
  }

  save(settings: InstitutionSettings, form: InstitutionForm): Observable<InstitutionSettings> {
    return this.hal.follow(settings, Rels.EDIT, 'PUT', { ...form, version: settings.version });
  }

  /** The body is the image itself; the browser writes its type in the request. */
  changeLogo(settings: InstitutionSettings, image: File): Observable<InstitutionSettings> {
    return this.hal.follow(settings, Rels.CHANGE_LOGO, 'PUT', image);
  }

  removeLogo(settings: InstitutionSettings): Observable<InstitutionSettings> {
    return this.hal.follow(settings, Rels.REMOVE_LOGO, 'DELETE');
  }

  notices(): Observable<HalCollection<Notice>> {
    return this.http.get<HalCollection<Notice>>(API.admin.institutionNotices);
  }

  addNotice(notices: HalCollection<Notice>, form: NoticeForm): Observable<HalCollection<Notice>> {
    return this.hal.follow(notices, Rels.ADD_NOTICE, 'POST', form);
  }

  changeNotice(notice: Notice, form: NoticeForm): Observable<HalCollection<Notice>> {
    return this.hal.follow(notice, Rels.EDIT, 'PUT', form);
  }

  deleteNotice(notice: Notice): Observable<HalCollection<Notice>> {
    return this.hal.follow(notice, Rels.DELETE, 'DELETE');
  }
}
