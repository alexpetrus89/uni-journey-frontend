import { HttpClient, HttpResponse } from '@angular/common/http';
import { inject, Injectable, LOCALE_ID } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';

import { actionUnavailable } from '../../../core/hal/hal-client.service';
import { linkPath } from '../../../core/hal/hal.model';
import { Career, CareerDocumentType, documentRel } from '../models/career.model';

/** A generated PDF and the file name the backend gave it. */
export interface CareerDocumentFile {
  readonly blob: Blob;
  readonly fileName: string;
}

/**
 * Downloads the PDF documents of a career by following its `document-*` links, in the language
 * of the UI (Italian or English). The request goes through HttpClient (same origin, session
 * cookie, error interceptor), then the browser saves the file.
 */
@Injectable({ providedIn: 'root' })
export class CareerDocumentsService {
  private readonly http = inject(HttpClient);
  private readonly lang = inject(LOCALE_ID).startsWith('it') ? 'it' : 'en';

  fetch(career: Career, type: CareerDocumentType): Observable<CareerDocumentFile> {
    const path = linkPath(career, documentRel(type));
    if (!path) return throwError(() => actionUnavailable(documentRel(type)));
    return this.http
      .get(path, { params: { lang: this.lang, download: 'true' }, responseType: 'blob', observe: 'response' })
      .pipe(map((response) => ({ blob: response.body ?? new Blob(), fileName: fileName(response, `${type}-${career.register}.pdf`) })));
  }

  /** Fetches the document and hands it to the browser as a download. */
  download(career: Career, type: CareerDocumentType): Observable<void> {
    return this.fetch(career, type).pipe(map((file) => save(file)));
  }
}

/** The file name of Content-Disposition (`attachment; filename="booklet-100011.pdf"`), else the fallback. */
export function fileName(response: HttpResponse<unknown>, fallback: string): string {
  const header = response.headers.get('Content-Disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
  return match ? decodeURIComponent(match[1]) : fallback;
}

function save(file: CareerDocumentFile): void {
  const url = URL.createObjectURL(file.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.fileName;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // the browser has started the download: the object URL can go once the click is processed
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
