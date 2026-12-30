import { HalLinks, HalResource } from '../../../core/hal/hal.model';

export type RequestStatus = 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN' | 'CONFIRMED' | 'EXPIRED';

export interface Attachment extends HalResource {
  readonly id: string;
  readonly fileName: string;
  readonly mediaType: string;
  readonly size: number;
  readonly uploadedAt: string;
}

/** A request to change degree course. Links: `edit`, `delete`, `submit`, `attach` (draft), `confirm`, `withdraw-request`. */
export interface DegreeChange extends HalResource {
  readonly id: string;
  readonly status: RequestStatus;
  readonly register: string;
  readonly from: string;
  readonly destinationId: string;
  readonly destination: string;
  readonly curriculum: string | null;
  readonly motivation: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly submittedAt: string | null;
  readonly closedAt: string | null;
  readonly attachments: readonly Attachment[];
  /** The professor's answer, null while there is none. */
  readonly evaluation: Evaluation | null;
}

export interface Evaluation {
  readonly at: string;
  /** The reasons of a refusal, a comment on an acceptance or null. */
  readonly note: string | null;
  /** Year of course the new career would start from, null for a refusal. */
  readonly entryYear: number | null;
  /** Until when the student can confirm, null unless the request waits for that. */
  readonly confirmBy: string | null;
  readonly recognized: readonly RecognizedCourse[];
}

/** A course of the new study plan that counts as passed, and the exams it comes from. */
export interface RecognizedCourse {
  readonly course: string;
  readonly cfu: number;
  readonly grade: number;
  readonly honors: boolean;
  readonly exams: readonly string[];
}

/** The student's requests; `request-change` when a new one can be written. */
export interface DegreeChanges {
  readonly items: readonly DegreeChange[];
  readonly _links: HalLinks;
}

export interface Destination {
  readonly id: string;
  readonly name: string;
}

export interface DegreeChangeForm {
  readonly destinationId: string;
  readonly curriculum: string | null;
  readonly motivation: string | null;
  readonly notes: string | null;
}

/** Same limits as the backend, which checks them again and looks inside the file. */
export const MAX_ATTACHMENTS = 5;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ACCEPTED_FILES = '.pdf,.jpg,.jpeg,.png';

/** Why a file cannot be attached, or null. */
export function fileProblem(file: File): string | null {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!ACCEPTED_FILES.split(',').includes(extension)) return $localize`${file.name}:name: is not a PDF, JPG or PNG file.`;
  if (file.size > MAX_FILE_SIZE) return $localize`${file.name}:name: is larger than 5 MB.`;
  return null;
}

/** 1536 -> "2 KB", 2621440 -> "2.5 MB", in the format of the language. */
export function fileSize(bytes: number, locale: string): string {
  const megabytes = bytes / (1024 * 1024);
  return megabytes >= 1
    ? `${megabytes.toLocaleString(locale, { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(bytes / 1024)).toLocaleString(locale)} KB`;
}

interface StatusText { readonly label: string; readonly badge: string; readonly hint: string | null }

export const STATUS_TEXT: Readonly<Record<RequestStatus, StatusText>> = {
  DRAFT: { label: $localize`:state of a request:Draft`, badge: '', hint: $localize`Only you can see it until you submit it.` },
  SUBMITTED: { label: $localize`:state of a request:Submitted`, badge: 'badge--primary', hint: $localize`A professor of the degree course you chose will evaluate it.` },
  ACCEPTED: { label: $localize`:state of a request:Accepted`, badge: 'badge--success', hint: $localize`Nothing changes in your career until you confirm.` },
  REJECTED: { label: $localize`:state of a request:Rejected`, badge: 'badge--danger', hint: null },
  WITHDRAWN: { label: $localize`:state of a request:Withdrawn`, badge: '', hint: null },
  CONFIRMED: { label: $localize`:state of a request:Confirmed`, badge: 'badge--success', hint: $localize`You have moved to the new degree course.` },
  EXPIRED: { label: $localize`:state of a request:Expired`, badge: 'badge--warning', hint: $localize`It was not confirmed in time.` },
};
