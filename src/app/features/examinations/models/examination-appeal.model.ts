import { HalResource } from '../../../core/hal/hal.model';

export interface AppealStudent {
  readonly register: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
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
  readonly professorCode: string;
  readonly professorFullName: string;
  readonly description: string;
  readonly date: string; // ISO date (yyyy-MM-dd)
  /** Filled only for the professor who manages the appeal. */
  readonly students: readonly AppealStudent[];
}
