import { AppRole } from '../../../core/session/session.model';

/** POST /api/v1/me/profiles/student */
export interface StudentProfileRequest {
  readonly degreeCourseName: string;
  readonly ordering: string;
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
  ROLE_STUDENT: { label: 'Student', icon: 'fa-user-graduate', text: 'Study plan, exam bookings and results.' },
  ROLE_PROFESSOR: { label: 'Professor', icon: 'fa-chalkboard-user', text: 'Your courses, exam appeals and results to record.' },
  ROLE_ADMIN: { label: 'Administrator', icon: 'fa-user-shield', text: 'Accounts of students, professors and administrators.' },
};
