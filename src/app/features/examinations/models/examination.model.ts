import { HalResource } from '../../../core/hal/hal.model';

/** A passed exam in the student's booklet. */
export interface Examination extends HalResource {
  readonly courseName: string;
  readonly courseCfu: number;
  readonly grade: number;
  readonly withHonors: boolean;
  readonly date: string; // ISO date (yyyy-MM-dd)
  readonly degreeCourseName: string;
}

export interface BookletSummary {
  readonly exams: number;
  readonly totalCfu: number;
  /** CFU-weighted average of the grades (30 cum laude counts as 30). */
  readonly weightedAverage: number;
  /** Weighted average on the 110 scale used for the graduation mark. */
  readonly graduationBase: number;
  readonly honours: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Credits and averages as Italian universities compute them: weighted by CFU. */
export function computeBookletSummary(examinations: readonly Examination[]): BookletSummary {
  const totalCfu = examinations.reduce((sum, e) => sum + e.courseCfu, 0);
  const weighted = totalCfu === 0 ? 0 : examinations.reduce((sum, e) => sum + e.grade * e.courseCfu, 0) / totalCfu;
  return {
    exams: examinations.length,
    totalCfu,
    weightedAverage: round2(weighted),
    graduationBase: round2((weighted * 110) / 30),
    honours: examinations.filter((e) => e.withHonors).length,
  };
}
