import { HalResource } from '../../../core/hal/hal.model';

export type UniversityLanguage = 'IT' | 'EN';

/** What PUT /institution-settings saves. An empty optional field is removed. */
export interface InstitutionForm {
  readonly name: string;
  readonly englishName: string;
  readonly shortName: string;
  readonly color: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
  readonly website: string;
  readonly language: UniversityLanguage;
}

/** GET /api/v1/institution-settings. `version` goes back with a change, refused when somebody else saved in the meantime. */
export interface InstitutionSettings extends HalResource, Readonly<Partial<Record<keyof InstitutionForm, string | null>>> {
  readonly name: string;
  readonly shortName: string;
  readonly color: string;
  readonly language: UniversityLanguage;
  readonly logoVersion?: string | null;
  readonly version: number;
}

export type NoticeLevel = 'INFO' | 'WARNING';

/** The two days (yyyy-MM-dd) are both included. */
export interface NoticeForm {
  readonly level: NoticeLevel;
  readonly italian: string;
  readonly english: string;
  readonly startsOn: string;
  readonly endsOn: string;
}

export interface Notice extends HalResource, NoticeForm {
  readonly id: string;
}

export type NoticeTime = 'OVER' | 'NOW' | 'TO_COME';

/** ISO days compare as text. */
export function noticeTime(notice: NoticeForm, today: string): NoticeTime {
  if (notice.endsOn < today) return 'OVER';
  return notice.startsOn > today ? 'TO_COME' : 'NOW';
}
