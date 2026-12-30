import { HalResource } from '../../../core/hal/hal.model';

export type CareerStatus = 'ACTIVE' | 'GRADUATED' | 'TRANSFERRED';

/**
 * One enrollment of the student in a degree course, with its own register, study plan and
 * booklet. A student has at most one ACTIVE career; `current` is the one the study plan, the
 * booklet and the appeals refer to (the active one, else the last closed one).
 * Links: `booklet` (GET, the career's booklet, in the student's own list).
 */
export interface Career extends HalResource {
  readonly careerId: string;
  readonly register: string;
  readonly degreeCourse: { readonly id: string; readonly name: string; readonly graduationClass: string; readonly duration: number } | null;
  readonly status: CareerStatus;
  readonly current: boolean;
  readonly enrolledOn: string;
  readonly graduatedOn: string | null;
  /** When the student left for another degree course: only a TRANSFERRED career has it. */
  readonly transferredOn?: string | null;
  readonly finalGrade: number | null;
  readonly finalHonors: boolean;
  /** CFU registered in the booklet out of the CFU of the study plan (null in summaries). */
  readonly earnedCfu: number | null;
  readonly totalCfu: number | null;
}

/** Body of POST enroll: a master degree course. */
export interface EnrollRequest {
  readonly degreeCourseName: string;
  readonly ordering: string;
  /** Name of the curriculum; null when the degree course has none. */
  readonly curriculum: string | null;
}

/** Body of POST graduate (admin): final grade out of 110, honours only with 110. */
export interface GraduationRequest {
  readonly finalGrade: number;
  readonly honors: boolean;
}

export const MIN_FINAL_GRADE = 66;
export const MAX_FINAL_GRADE = 110;

/** Share of the plan's CFU already in the booklet, 0–100. */
export function careerProgress(career: Career): number {
  if (!career.totalCfu) return 0;
  return Math.min(100, Math.round(((career.earnedCfu ?? 0) / career.totalCfu) * 100));
}

/** "110 e lode" style final grade, or null for a career without a degree. */
export function finalGradeLabel(career: Career): string | null {
  if (career.finalGrade == null) return null;
  return career.finalHonors ? $localize`${career.finalGrade}/110 cum laude` : `${career.finalGrade}/110`;
}

/** The current career, if the list has one. */
export function currentCareer(careers: readonly Career[]): Career | undefined {
  return careers.find((c) => c.current);
}

/**
 * PDF documents of a career. The backend adds a `document-<type>` link (GET, application/pdf)
 * for each document issued for the career's state: booklet and transcript always, the
 * enrollment certificate while ACTIVE, the degree certificate once GRADUATED.
 */
export type CareerDocumentType = 'booklet' | 'transcript' | 'enrollment-certificate' | 'degree-certificate';

export const CAREER_DOCUMENT_TYPES: readonly CareerDocumentType[] = ['booklet', 'transcript', 'enrollment-certificate', 'degree-certificate'];

/** HAL relation of a document: `document-booklet`, ... */
export function documentRel(type: CareerDocumentType): string {
  return `document-${type}`;
}

/** The documents the backend offers for this career, in a fixed order. */
export function careerDocuments(career: Career): CareerDocumentType[] {
  return CAREER_DOCUMENT_TYPES.filter((type) => career._links?.[documentRel(type)] !== undefined);
}

export function documentLabel(type: CareerDocumentType): string {
  switch (type) {
    case 'booklet':
      return $localize`Booklet printout`;
    case 'transcript':
      return $localize`Transcript of records`;
    case 'enrollment-certificate':
      return $localize`Enrollment certificate`;
    case 'degree-certificate':
      return $localize`Degree certificate`;
  }
}
