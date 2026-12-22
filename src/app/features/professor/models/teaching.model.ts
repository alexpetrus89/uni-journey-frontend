import { HalResource } from '../../../core/hal/hal.model';
import { AppealStudent, ExaminationAppeal } from '../../examinations/models/examination-appeal.model';

export type { AppealStudent };

/**
 * What the authenticated professor examines (GET /teaching/courses): a course, or one module of an
 * integrated course (`moduleId`, `moduleName`; `cfu` is then the module's). Link `create-appeal`.
 */
export interface TeachingCourse extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
  readonly moduleId?: string | null;
  readonly moduleName?: string | null;
  readonly courseCfu?: number;
  readonly yearOfStudy: number;
  readonly degreeCourseName: string | null;
}

/** Appeal as seen by its professor: booked students + links `self`, `delete`, `outcomes`. */
export type ProfessorAppeal = ExaminationAppeal;

/** Server-side filter of GET /teaching/appeals. */
export type AppealFilter = 'UPCOMING' | 'TO_GRADE' | 'ALL';

export interface CreateAppealRequest {
  readonly courseId: string;
  /** Required for an integrated course: the module examined. */
  readonly moduleId?: string | null;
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

/** One choice of the "schedule an exam" form: a course, or a module of an integrated course. */
export function teachingKey(course: Pick<TeachingCourse, 'id' | 'moduleId'>): string {
  return course.moduleId ? `${course.id}/${course.moduleId}` : course.id;
}

/** "Course" or "Course – module". */
export function teachingLabel(course: Pick<TeachingCourse, 'name' | 'moduleName'>): string {
  return course.moduleName ? `${course.name} – ${course.moduleName}` : course.name;
}

export interface DegreeTeaching {
  readonly name: string;
  readonly courses: readonly TeachingCourse[];
}

/** The professor's courses grouped by degree course (by name), each group by year and name. */
export function coursesByDegree(courses: readonly TeachingCourse[]): DegreeTeaching[] {
  const groups = new Map<string, TeachingCourse[]>();
  for (const course of courses) {
    const name = course.degreeCourseName ?? '';
    groups.set(name, [...(groups.get(name) ?? []), course]);
  }
  return [...groups]
    .map(([name, list]) => ({ name, courses: list.sort((a, b) => a.yearOfStudy - b.yearOfStudy || a.name.localeCompare(b.name)) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export interface ResultFigures {
  readonly graded: number;
  readonly passed: number;
  /** Mean of the passing grades; null while there is none. */
  readonly average: number | null;
}

/** How an exam session is going: absent and failed students are graded, not passed. */
export function resultFigures(rows: readonly AppealOutcome[]): ResultFigures {
  const passing = rows.filter((r) => r.graded && r.present && r.grade >= MIN_PASSING_GRADE);
  return {
    graded: rows.filter((r) => r.graded).length,
    passed: passing.length,
    average: passing.length === 0 ? null : passing.reduce((sum, r) => sum + r.grade, 0) / passing.length,
  };
}
