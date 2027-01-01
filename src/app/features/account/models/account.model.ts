import { AppRole } from '../../../core/session/session.model';
import { ExternalDegree } from '../../../shared/external-degree/external-degree.model';

/** POST /api/v1/me/profiles/student */
export interface StudentProfileRequest {
  readonly degreeCourseName: string;
  readonly ordering: string;
  /** Name of the curriculum; null when the degree course has none. */
  readonly curriculum: string | null;
  /** For a master: the bachelor's degree taken elsewhere. */
  readonly externalDegree: ExternalDegree | null;
}

/** POST /api/v1/me/profiles/professor */
export interface ProfessorProfileRequest {
  readonly invitationCode: string;
}

/** 201 body of both self-service endpoints: every role of the account after the change. */
export interface ProfileCreated {
  readonly roles: readonly AppRole[];
}

export const DEFAULT_ORDERING = 'ORD270';

/** How each role is presented in the role choice. */
export const ROLE_CARDS: Readonly<Record<AppRole, { readonly label: string; readonly icon: string; readonly text: string }>> = {
  ROLE_STUDENT: { label: $localize`Student`, icon: 'fa-user-graduate', text: $localize`Study plan, exam bookings and results.` },
  ROLE_PROFESSOR: { label: $localize`Professor`, icon: 'fa-chalkboard-user', text: $localize`Your courses, exam appeals and results to record.` },
  ROLE_ADMIN: { label: $localize`Administrator`, icon: 'fa-user-shield', text: $localize`Accounts of students, professors and administrators.` },
};

/** GET /api/v1/me/account (HAL): the signed-in account as its holder sees it. */
export interface MyAccount {
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  /** ISO date (yyyy-MM-dd). */
  readonly dob: string;
  readonly taxCode: string;
  readonly phone: string | null;
  readonly street: string;
  readonly zipCode: string;
  readonly city: string;
  /** ISO 3166 code for accounts created by this app; older data may hold a name. */
  readonly country: string;
  readonly roles: readonly AppRole[];
  readonly student?: { readonly register: string; readonly degreeCourse: string };
  readonly professor?: { readonly professorCode: string };
}

/** PUT /api/v1/me/account/contact: the only data the holder can change. */
export interface ContactDetails {
  readonly street: string;
  readonly zipCode: string;
  readonly city: string;
  readonly country: string;
  readonly phone: string;
}
