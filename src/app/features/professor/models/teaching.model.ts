import { HalResource } from '../../../core/hal/hal.model';
import { AppealStudent, ExaminationAppeal } from '../../examinations/models/examination-appeal.model';

export type { AppealStudent };

/** Course taught by the authenticated professor (GET /teaching/courses); link `create-appeal`. */
export interface TeachingCourse extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly degreeCourseName: string | null;
}

/** Appeal as seen by its professor: booked students + links `self`, `delete`, `outcomes`. */
export type ProfessorAppeal = ExaminationAppeal;

/** Server-side filter of GET /teaching/appeals. */
export type AppealFilter = 'UPCOMING' | 'TO_GRADE' | 'ALL';

export interface CreateAppealRequest {
  readonly courseId: string;
  readonly date: string;          // yyyy-MM-dd, future
  readonly description: string | null;
}

/** One row of the appeal report: a booked student and his outcome, if any; link `record` while gradable. */
export interface AppealOutcome extends HalResource {
  readonly register: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly outcomeId: number | null;
  readonly graded: boolean;
  readonly present: boolean;
  readonly grade: number;
  readonly withHonors: boolean;
  readonly resolved: boolean;
  readonly message: string | null;
}

export interface RecordOutcomeRequest {
  readonly present: boolean;
  readonly grade: number;
  readonly withHonors: boolean;
}

export const MIN_PASSING_GRADE = 18;
export const MAX_GRADE = 30;

/** Today as yyyy-MM-dd in local time (appeal dates are plain dates). */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
