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
  readonly courses: readonly StudyPlanCourse[];
}

/** Body of PUT /study-plan/swap (field names as in the backend SwapCoursesRequest). */
export interface SwapCourseRequest {
  readonly courseToAdd: string;
  readonly degreeCourseOfCourseToAdd: string;
  readonly courseToRemove: string;
  readonly degreeCourseOfCourseToRemove: string;
}
