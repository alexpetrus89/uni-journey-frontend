import { HalResource } from '../../../core/hal/hal.model';

/** The professor of a course or module; without names and not `active` when the profile was removed. */
export interface AssignedProfessor {
  readonly professorCode: string;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly active: boolean;
}

/** Something a professor is assigned to (links `assign-professor`, `unassign-professor`). */
interface Taught extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
  readonly professor: AssignedProfessor | null;
}

export type CourseModuleAssignment = Taught;

/** GET /courses?degreeCourse= (backend CourseAssignmentView). `modules` is empty for a course examined as a whole. */
export interface CourseAssignment extends Taught {
  readonly type: string;
  readonly yearOfStudy: number;
  readonly modules: readonly CourseModuleAssignment[];
}

/** GET /courses/assignable-professors. */
export interface AssignableProfessor {
  readonly professorCode: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly username: string;
}

/** Nobody teaches it, or someone whose profile was removed. */
export function needsProfessor(taught: Taught): boolean {
  return !taught.professor?.active;
}

/** How many professors a course still needs: its own (the coordinator, if it has modules) and one per module. */
export function missingProfessors(course: CourseAssignment): number {
  return [course, ...course.modules].filter(needsProfessor).length;
}
