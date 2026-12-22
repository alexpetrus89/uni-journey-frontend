import { HalResource } from '../../../core/hal/hal.model';
import { ExaminationAppeal } from './examination-appeal.model';

/** Student outcome (HAL): links `accept` and `resolve` are present only while allowed. */
export interface ExaminationOutcome extends HalResource {
  readonly id: number;
  readonly register: string;
  readonly appeal: ExaminationAppeal;
  readonly present: boolean;
  readonly grade: number;
  readonly withHonors: boolean;
  /** true once the student has accepted, refused or acknowledged it. */
  readonly accepted?: boolean;
  readonly message?: string | null;
}

export type OutcomeResult = 'ABSENT' | 'FAILED' | 'INSUFFICIENT' | 'PASSED';

/**
 * Mirrors the grading rules from the legacy Thymeleaf view:
 * - not present               -> ABSENT
 * - present, grade < 0        -> FAILED
 * - present, 0 <= grade < 18  -> INSUFFICIENT
 * - present, grade >= 18      -> PASSED (student can accept or refuse)
 */
export function resolveOutcomeResult(outcome: ExaminationOutcome): OutcomeResult {
  if (!outcome.present) return 'ABSENT';
  if (outcome.grade < 0) return 'FAILED';
  if (outcome.grade < 18) return 'INSUFFICIENT';
  return 'PASSED';
}

export const RESULT_LABEL: Readonly<Record<OutcomeResult, string>> = {
  ABSENT: $localize`Absent`,
  FAILED: $localize`Failed`,
  INSUFFICIENT: $localize`Not passed`,
  PASSED: $localize`Passed`,
};
