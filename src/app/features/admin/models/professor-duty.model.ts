import { HalResource } from '../../../core/hal/hal.model';
import { Duty } from '../../../core/session/professor-duty.model';

/** A professor who holds a duty (link `withdraw`). */
export interface DutyHolder extends HalResource {
  readonly professorCode: string;
  readonly firstName: string;
  readonly lastName: string;
}

/** GET /professor-duties?degreeCourse=: one duty of a degree course and who holds it (link `entrust`). */
export interface DegreeDuty extends HalResource {
  readonly duty: Duty;
  readonly professors: readonly DutyHolder[];
}
