import { HalResource } from '../../../core/hal/hal.model';
import { CourseDto } from '../../course/models/course.model';

/**
 * A course of the plan (link `replace` if it can be replaced) or a swap candidate
 * (link `swap` if it can take the place of the course being replaced).
 */
export interface StudyPlanCourse extends CourseDto, HalResource {}

export interface StudyPlanDto extends HalResource {
  ordering: string;
  courses: StudyPlanCourse[];
}

/** Body of PUT /study-plan/swap (field names as in the backend SwapCoursesRequest). */
export interface SwapCourseRequest {
  courseToAdd: string;
  degreeCourseOfCourseToAdd: string;
  courseToRemove: string;
  degreeCourseOfCourseToRemove: string;
}
export { CourseDto };
