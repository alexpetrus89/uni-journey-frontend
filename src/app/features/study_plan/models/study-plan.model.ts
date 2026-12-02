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
