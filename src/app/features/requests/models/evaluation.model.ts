import { HalResource } from '../../../core/hal/hal.model';
import { DegreeChange } from './degree-change.model';

/** GET /teaching/degree-changes: a request as the professor sees it. */
export interface RequestToEvaluate extends DegreeChange {
  readonly firstName: string;
  readonly lastName: string;
}

export interface PassedExam {
  readonly id: string;
  readonly name: string;
  /** CourseType of the backend. */
  readonly subject: string | null;
  readonly cfu: number;
  readonly grade: number;
  readonly honors: boolean;
  readonly date: string;
}

export interface PlanCourse {
  readonly id: string;
  readonly name: string;
  readonly subject: string | null;
  readonly cfu: number;
  readonly yearOfStudy: number;
  /** Ids of the exams the backend proposes: same name, CFU enough. */
  readonly proposed: readonly string[];
}

/** GET /teaching/degree-changes/{id}. Links `approve` and `reject` while an answer is possible. */
export interface EvaluationSheet extends HalResource {
  readonly request: RequestToEvaluate;
  readonly exams: readonly PassedExam[];
  readonly plan: readonly PlanCourse[];
  readonly lastYear: number;
  /** Year of course -> recognised CFU that suggest it. */
  readonly entryThresholds: Readonly<Record<string, number>>;
}

/** Course id -> ids of the exams chosen for it. */
export type Matches = Readonly<Record<string, readonly string[]>>;

export function proposedMatches(sheet: EvaluationSheet): Matches {
  return Object.fromEntries(sheet.plan.filter((course) => course.proposed.length).map((course) => [course.id, course.proposed]));
}

/** The latest year whose threshold the recognised CFU reach, 1 without thresholds. */
export function suggestedYear(sheet: EvaluationSheet, recognizedCfu: number): number {
  return Object.entries(sheet.entryThresholds)
    .filter(([year, cfu]) => recognizedCfu >= cfu && Number(year) <= sheet.lastYear)
    .reduce((latest, [year]) => Math.max(latest, Number(year)), 1);
}
