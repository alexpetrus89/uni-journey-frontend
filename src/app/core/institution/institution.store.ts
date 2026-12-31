import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, DOCUMENT, inject, Injectable, LOCALE_ID, signal } from '@angular/core';
import { catchError, firstValueFrom, Observable, of, timeout } from 'rxjs';

import { API } from '../config/api-endpoints';
import { HANDLES_ERRORS_LOCALLY } from '../interceptors/error-context';
import { brandStyles } from './brand-palette';
import { DEFAULT_INSTITUTION, Institution, UniversityNotice } from './institution.model';

/** The first page waits for the profile this long, then goes on with the default one. */
const PATIENCE_MS = 3000;
const DISMISSED_KEY = 'dismissed-notices';

/** Who the university is and what it has to say, read before the first page (app.config.ts) and after a change. */
@Injectable({ providedIn: 'root' })
export class InstitutionStore {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly italian = inject(LOCALE_ID).startsWith('it');

  private readonly state = signal<Institution>(DEFAULT_INSTITUTION);
  private readonly allNotices = signal<readonly UniversityNotice[]>([]);
  private readonly dismissed = signal<readonly string[]>(this.readDismissed());

  readonly profile = this.state.asReadonly();
  readonly name = computed(() => (this.italian ? null : this.state().englishName) || this.state().name);
  /** The version is in the address: the browser keeps the image and asks again only when it changes. */
  readonly logoUrl = computed(() => {
    const version = this.state().logoVersion;
    return version ? `${API.institution.logo}?v=${encodeURIComponent(version)}` : null;
  });
  readonly notices = computed(() => this.allNotices()
    .filter((notice) => !this.dismissed().includes(notice.id))
    .map((notice) => ({ id: notice.id, level: notice.level, text: this.italian ? notice.italian : notice.english })));

  /** Never fails: a page without the name of the university is better than no page. */
  async load(): Promise<void> {
    const [profile, notices] = await Promise.all([
      this.read<Institution>(API.institution.profile),
      this.read<readonly UniversityNotice[]>(API.institution.notices),
    ]);
    if (profile) {
      this.state.set(profile);
      this.paint(profile.color);
    }
    if (notices) this.allNotices.set(notices);
  }

  /** Closes a notice until the browser tab is closed. */
  dismiss(id: string): void {
    this.dismissed.update((ids) => [...ids, id]);
    try {
      sessionStorage.setItem(DISMISSED_KEY, JSON.stringify(this.dismissed()));
    } catch {
      // storage unavailable (private mode): the notice comes back at the next load
    }
  }

  private read<T>(url: string): Promise<T | null> {
    const answer: Observable<T | null> = this.http
      .get<T>(url, { context: new HttpContext().set(HANDLES_ERRORS_LOCALLY, true) })
      .pipe(timeout(PATIENCE_MS), catchError(() => of(null)));
    return firstValueFrom(answer);
  }

  /** The tokens made from the colour go after the stylesheet, which has the same selectors. */
  private paint(color: string): void {
    const id = 'brand-palette';
    const style = this.document.getElementById(id) ?? this.document.createElement('style');
    style.id = id;
    style.textContent = brandStyles(color);
    this.document.head.append(style);
    this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }

  private readDismissed(): readonly string[] {
    try {
      const saved: unknown = JSON.parse(sessionStorage.getItem(DISMISSED_KEY) ?? '[]');
      return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
}
