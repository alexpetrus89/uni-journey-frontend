import { HalResource } from '../../../core/hal/hal.model';

/** A module of an integrated course, passed and accepted. */
export interface ModuleEntry {
  readonly name: string;
  readonly cfu: number;
  readonly grade: number;
  readonly withHonors: boolean;
  readonly date: string; // ISO date
}

/** A passed exam in the student's booklet. */
export interface Examination extends HalResource {
  readonly courseName: string;
  readonly courseCfu: number;
  readonly grade: number;
  readonly withHonors: boolean;
  readonly date: string; // ISO date (yyyy-MM-dd)
  readonly degreeCourseName: string;
  /** The exams of a previous career this entry was recognised from; missing for an exam passed in this one. */
  readonly recognizedFrom?: string;
  /** For an integrated course, the modules whose grades made up the entry. */
  readonly modules?: readonly ModuleEntry[];
}

/**
 * An integrated course in progress: some modules passed, the others still to pass by
 * `validUntil` (the end of the last academic year in which the passed modules all count). Once `lapsed`, the passed
 * modules no longer count and must be taken again.
 */
export interface PartialExam extends HalResource {
  readonly courseId: string;
  readonly courseName: string;
  readonly courseCfu: number;
  readonly degreeCourseName: string | null;
  readonly passedModules: readonly ModuleEntry[];
  readonly missingModules: readonly { readonly name: string; readonly cfu: number }[];
  readonly academicYear: string; // e.g. 2026/2027
  readonly validUntil: string;   // ISO date
  readonly lapsed: boolean;
}

/** Result of accepting a grade: the new booklet entry, or the integrated course still in progress. */
export interface GradeAcceptance extends HalResource {
  readonly recorded: boolean;
  readonly entry?: Examination;
  readonly partial?: PartialExam;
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

/** The weighted average the booklet would have with one more grade. */
export function averageWith(examinations: readonly Examination[], grade: number, cfu: number): number {
  return computeBookletSummary([...examinations, { grade, courseCfu: cfu } as Examination]).weightedAverage;
}
