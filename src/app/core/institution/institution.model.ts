/** GET /api/v1/institution: the university this installation serves. What is optional is null (or missing) when there is none. */
export interface Institution {
  readonly name: string;
  readonly englishName?: string | null;
  readonly shortName: string;
  /** "#rrggbb": white text can be read on it (contrast of at least 4.5 to 1, checked by the backend). */
  readonly color: string;
  readonly address?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly website?: string | null;
  /** Changes with the logo; null without one. */
  readonly logoVersion?: string | null;
}

/** GET /api/v1/institution/notices: only the notices to show today, the warnings first. */
export interface UniversityNotice {
  readonly id: string;
  readonly level: 'INFO' | 'WARNING';
  readonly italian: string;
  readonly english: string;
}

/** Shown when the backend does not answer: no contacts, because wrong ones are worse than none. */
export const DEFAULT_INSTITUTION: Institution = { name: 'Uni Journey', shortName: 'Uni Journey', color: '#0e5e67' };
