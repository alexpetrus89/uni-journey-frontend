import { HalResource } from '../../../core/hal/hal.model';

/** What POST and PUT /regulations save. The days are MM-dd, the same every year. */
export interface RegulationForm {
  /** The calendar year in which its first academic year begins. */
  readonly firstYear: number;
  readonly firstSemesterEnd: string;
  readonly secondSemesterEnd: string;
  readonly secondYearEntryCfu: number;
  readonly thirdYearEntryCfu: number;
  readonly yearCfuTolerance: number;
  readonly bachelorFreeChoiceCfu: number;
  readonly masterFreeChoiceCfu: number;
  readonly bachelorMaxExams: number;
  readonly masterMaxExams: number;
  readonly singleCycleFreeChoiceCfu: number;
  readonly singleCycleMaxExams: number;
  readonly internshipRequired: boolean;
  readonly moduleValidityYears: number;
}

export type RegulationState = 'PAST' | 'IN_FORCE' | 'TO_COME';

/** An item of GET /regulations, latest first: `edit` and `delete` while it has not begun. */
export interface Regulation extends HalResource, RegulationForm {
  /** "2026/2027" */
  readonly academicYear: string;
  readonly state: RegulationState;
  readonly version: number;
}
