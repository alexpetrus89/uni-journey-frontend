import { HalResource } from '../../../core/hal/hal.model';

/**
 * A course of the plan (link `replace` if it can leave the plan) or a swap candidate
 * (link `swap` if it can take the place of the course being replaced).
 */
export interface StudyPlanCourse extends HalResource {
  readonly name: string;
  readonly degreeCourse: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly mandatoryCourse: boolean;
  readonly type: string;
  /** The modules of an integrated course, examined one by one and recorded together. */
  readonly modules?: readonly { readonly name: string; readonly cfu: number }[];
}

export interface StudyPlan extends HalResource {
  readonly ordering: string;
  /** The curriculum the plan was copied from; null for a plan with every course of the degree course. */
  readonly curriculum: string | null;
  readonly courses: readonly StudyPlanCourse[];
  readonly slots: readonly PlanSlot[];
}

/**
 * An elective slot of a plan with a curriculum. `course` is the name of the chosen course (also among
 * the courses of the plan), null while the slot is empty. No `options` means a free choice. Link
 * `choose` (GET, the courses that can fill it) until the exam of the course is passed.
 */
export interface PlanSlot extends HalResource {
  readonly id: string;
  readonly yearOfStudy: number;
  readonly semester: number;
  readonly cfu: number;
  readonly options: readonly string[];
  readonly course: string | null;
}

/** Body of PUT /study-plan/slots/{id}. */
export interface ChooseElectiveRequest {
  readonly course: string;
  readonly degreeCourse: string;
}

/** Body of PUT /study-plan/swap (field names as in the backend SwapCoursesRequest). */
export interface SwapCourseRequest {
  readonly courseToAdd: string;
  readonly degreeCourseOfCourseToAdd: string;
  readonly courseToRemove: string;
  readonly degreeCourseOfCourseToRemove: string;
}
