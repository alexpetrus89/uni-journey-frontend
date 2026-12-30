import { HalResource } from '../../../core/hal/hal.model';

export interface AppealStudent {
  readonly register: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
}

/** The module an appeal examines, for an integrated course. */
export interface AppealModule {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
}

/**
 * Examination appeal (HAL). The available actions are links:
 * student `book` / `cancel-booking`; professor `self`, `delete`, `outcomes`.
 */
export interface ExaminationAppeal extends HalResource {
  readonly id: number;
  readonly courseId: string;
  readonly degreeCourse: string;
  readonly course: string;
  readonly courseCfu: number;
  /** Present when the course is integrated: the appeal examines only this module. */
  readonly module?: AppealModule | null;
  readonly professorCode: string;
  readonly professorFullName: string;
  readonly description: string;
  readonly date: string; // ISO date (yyyy-MM-dd)
  /** The student cannot sit this exam yet: the first day they can (ISO date). Absent when nothing stops them. */
  readonly opensOn?: string | null;
  /** Names of the exams to pass before this one; absent when there are none. */
  readonly missingPrerequisites?: readonly string[];
  /** Filled only for the professor who manages the appeal. */
  readonly students: readonly AppealStudent[];
}

/** "Course" or, for a module of an integrated course, "Course – module". */
export function appealLabel(appeal: Pick<ExaminationAppeal, 'course' | 'module'>): string {
  return appeal.module ? `${appeal.course} – ${appeal.module.name}` : appeal.course;
}

/** CFU the appeal is worth: the module's for an integrated course. */
export function appealCfu(appeal: Pick<ExaminationAppeal, 'courseCfu' | 'module'>): number {
  return appeal.module?.cfu ?? appeal.courseCfu;
}
