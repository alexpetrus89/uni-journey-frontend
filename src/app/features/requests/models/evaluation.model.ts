import { HalResource } from '../../../core/hal/hal.model';
import { DegreeChange } from './degree-change.model';

/** GET /teaching/degree-changes: a request as the professor sees it. */
export interface RequestToEvaluate extends DegreeChange {
  readonly firstName: string;
  readonly lastName: string;
}

/** An exam passed in another career, or a module of an integrated one: each with its CFU and its grade. */
export interface PassedExam {
  readonly id: string;
  readonly name: string;
  /** CourseType of the backend. */
  readonly subject: string | null;
  readonly cfu: number;
  readonly grade: number;
  readonly honors: boolean;
  readonly date: string;
  /** Where it was passed, when the exams come from more than one career. */
  readonly degreeCourse?: string;
}

export interface PlanCourse {
  readonly id: string;
  readonly name: string;
  readonly subject: string | null;
  readonly cfu: number;
  readonly yearOfStudy: number;
  /** Ids of the exams the backend proposes: same name or a part of it, CFU enough. An exam can be there for several courses. */
  readonly proposed: readonly string[];
  /** One the student could choose for a place still empty in the plan. */
  readonly elective?: boolean;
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

/** The exams on one side and the courses still to pass on the other. */
export interface ExamsAndPlan {
  readonly exams: readonly PassedExam[];
  readonly plan: readonly PlanCourse[];
}

/** An exam with CFU that count for nothing yet. */
export interface FreeExam extends PassedExam {
  readonly left: number;
}

/** A course of the plan with the exams chosen for it and those it can still take. */
export interface MatchRow {
  readonly course: PlanCourse;
  readonly chosen: readonly PassedExam[];
  readonly cfu: number;
  readonly sameSubject: readonly FreeExam[];
  readonly others: readonly FreeExam[];
}

export function proposedMatches(sheet: ExamsAndPlan): Matches {
  return Object.fromEntries(sheet.plan.filter((course) => course.proposed.length).map((course) => [course.id, course.proposed]));
}

/**
 * The exams with CFU left. As in the backend, an exam that is the only one of a course gives it the CFU of the course and keeps the others;
 * together with other exams it is used up.
 */
export function freeExams(sheet: ExamsAndPlan, matches: Matches): readonly FreeExam[] {
  return sheet.exams.map((exam) => {
    const courses = coursesOf(exam, sheet, matches);
    const usedUp = courses.some((course) => matches[course.id].length > 1);
    return { ...exam, left: usedUp ? 0 : exam.cfu - courses.reduce((sum, course) => sum + course.cfu, 0) };
  }).filter((exam) => exam.left > 0);
}

function coursesOf(exam: PassedExam, sheet: ExamsAndPlan, matches: Matches): readonly PlanCourse[] {
  return sheet.plan.filter((course) => matches[course.id]?.includes(exam.id));
}

export function matchRows(sheet: ExamsAndPlan, matches: Matches): readonly MatchRow[] {
  const allFree = freeExams(sheet, matches);
  return sheet.plan.map((course) => {
    const chosen = sheet.exams.filter((exam) => matches[course.id]?.includes(exam.id));
    // an exam that counts for several courses is the only one of each
    const isShared = chosen.some((exam) => coursesOf(exam, sheet, matches).length > 1);
    const free = isShared ? [] : allFree.filter((exam) => !chosen.some((other) => other.id === exam.id)
      && (exam.left === exam.cfu || (!chosen.length && exam.left >= course.cfu)));
    const isSame = (exam: PassedExam) => exam.subject !== null && exam.subject === course.subject;
    return {
      course, chosen, cfu: chosen.reduce((sum, exam) => sum + exam.cfu, 0),
      sameSubject: free.filter(isSame), others: free.filter((exam) => !isSame(exam)),
    };
  });
}

/** CFU of the courses that count as passed. */
export function recognizedCfu(rows: readonly MatchRow[]): number {
  return rows.filter((row) => row.chosen.length).reduce((sum, row) => sum + row.course.cfu, 0);
}

/** Why the matches cannot be sent, or null: the backend refuses exams for fewer CFU than the course. */
export function matchProblem(rows: readonly MatchRow[]): string | null {
  const short = rows.filter((row) => row.chosen.length && row.cfu < row.course.cfu);
  return short.length ? $localize`Exams for too few CFU: ${short.map((row) => row.course.name).join(', ')}:courses:.` : null;
}

/** The body the backend expects. */
export function toRecognitions(matches: Matches): readonly { readonly courseId: string; readonly examIds: readonly string[] }[] {
  return Object.entries(matches).filter(([, exams]) => exams.length).map(([courseId, examIds]) => ({ courseId, examIds }));
}

/** The latest year whose threshold the recognised CFU reach, 1 without thresholds. */
export function suggestedYear(sheet: EvaluationSheet, recognizedCfu: number): number {
  return Object.entries(sheet.entryThresholds)
    .filter(([year, cfu]) => recognizedCfu >= cfu && Number(year) <= sheet.lastYear)
    .reduce((latest, [year]) => Math.max(latest, Number(year)), 1);
}
