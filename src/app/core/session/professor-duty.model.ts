/** What the administrators may entrust to a professor for one degree course (backend enum Duty). */
export type Duty = 'CURRICULA' | 'DEGREE_CHANGES' | 'CREDIT_RECOGNITIONS';

/** GET /teaching/duties: a duty the signed-in professor holds. */
export interface HeldDuty {
  readonly duty: Duty;
  readonly degreeCourseId: string;
  readonly degreeCourse: string;
  readonly graduationClass: string;
}
