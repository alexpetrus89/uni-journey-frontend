import { HalResource } from '../../../core/hal/hal.model';
import { Evaluation } from './degree-change.model';
import { ExamsAndPlan } from './evaluation.model';

export type CreditStatus = 'OPEN' | 'RECOGNIZED' | 'REJECTED';

/** GET /student/credit-recognitions: opened by the enrollment in a second master with exams already passed in another. */
export interface CreditRecognition {
  readonly id: string;
  readonly status: CreditStatus;
  /** Of the new career. */
  readonly register: string;
  readonly degreeCourse: string;
  readonly openedAt: string;
  /** False while the administrators have entrusted nobody with it. */
  readonly hasEvaluator: boolean;
  readonly evaluation: Pick<Evaluation, 'at' | 'note' | 'recognized'> | null;
}

/** GET /teaching/credit-recognitions: a file as the professor sees it. */
export interface CreditsToEvaluate extends CreditRecognition, HalResource {
  readonly firstName: string;
  readonly lastName: string;
}

/** GET /teaching/credit-recognitions/{id}. Links `approve` and `reject` while an answer is possible. */
export interface CreditSheet extends HalResource, ExamsAndPlan {
  readonly file: CreditsToEvaluate;
}

export const CREDIT_STATUS_TEXT: Readonly<Record<CreditStatus, { readonly label: string; readonly badge: string }>> = {
  OPEN: { label: $localize`:state of the credits already earned:To evaluate`, badge: 'badge--primary' },
  RECOGNIZED: { label: $localize`:state of the credits already earned:Recognised`, badge: 'badge--success' },
  REJECTED: { label: $localize`:state of the credits already earned:Not recognised`, badge: 'badge--danger' },
};
