import { HalResource } from '../../../core/hal/hal.model';

/** Another course of the same degree course: a prerequisite (`remove-prerequisite`) or one to be (`add-prerequisite`). */
export interface PrerequisiteItem extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly yearOfStudy: number;
  readonly semester: number;
}

/** GET /prerequisites?degreeCourse= (backend CoursePrerequisitesView). `candidates` are those the rules allow now. */
export interface CoursePrerequisites {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly semester: number;
  readonly prerequisites: readonly PrerequisiteItem[];
  readonly candidates: readonly PrerequisiteItem[];
}
