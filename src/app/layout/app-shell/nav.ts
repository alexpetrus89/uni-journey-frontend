import { AppRole } from '../../core/session/session.model';

export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly link: string;
  readonly queryParams?: Readonly<Record<string, string>>;
  /** Highlight only on an exact URL match (section homes). */
  readonly exact?: boolean;
}

export interface NavSection {
  readonly title: string | null;
  readonly items: readonly NavItem[];
}

/** Sidebar per role. URLs are the ones the backend redirects to after login. */
export const NAV_BY_ROLE: Readonly<Record<AppRole, readonly NavSection[]>> = {
  ROLE_STUDENT: [
    { title: null, items: [{ label: 'Overview', icon: 'fa-house', link: '/user_student/student-home', exact: true }] },
    {
      title: $localize`Studies`,
      items: [
        { label: 'Study plan', icon: 'fa-list-check', link: '/study_plan/read' },
        { label: 'Booklet', icon: 'fa-book', link: '/user_student/examinations/booklet' },
      ],
    },
    {
      title: $localize`Exams`,
      items: [
        { label: 'Book an exam', icon: 'fa-calendar-plus', link: '/user_student/examinations/appeals/available' },
        { label: 'My bookings', icon: 'fa-calendar-check', link: '/user_student/examinations/appeals/booked' },
        { label: 'Results', icon: 'fa-square-poll-vertical', link: '/user_student/examinations/outcomes' },
      ],
    },
    { title: 'University', items: [{ label: 'Degree courses', icon: 'fa-building-columns', link: '/catalog' }] },
  ],
  ROLE_PROFESSOR: [
    { title: null, items: [{ label: 'Overview', icon: 'fa-house', link: '/user_professor/professor-home', exact: true }] },
    { title: 'Teaching', items: [{ label: 'Exam appeals', icon: 'fa-calendar-days', link: '/user_professor/appeals' }] },
    { title: 'University', items: [{ label: 'Degree courses', icon: 'fa-building-columns', link: '/catalog' }] },
  ],
  ROLE_ADMIN: [
    { title: null, items: [{ label: 'Overview', icon: 'fa-house', link: '/user_admin/admin-home', exact: true }] },
    {
      title: $localize`Accounts`,
      items: [
        { label: 'Students', icon: 'fa-user-graduate', link: '/user_admin/users/students' },
        { label: 'Professors', icon: 'fa-chalkboard-user', link: '/user_admin/users/professors' },
        { label: 'Administrators', icon: 'fa-user-shield', link: '/user_admin/users/admins' },
        { label: 'New staff account', icon: 'fa-user-plus', link: '/user_admin/users/new' },
        { label: 'Locked accounts', icon: 'fa-user-lock', link: '/user_admin/locked-accounts' },
      ],
    },
    {
      title: $localize`System`,
      items: [
        { label: 'Monitoring', icon: 'fa-chart-line', link: '/user_admin/monitoring' },
        { label: 'Audit log', icon: 'fa-clipboard-list', link: '/user_admin/audit' },
      ],
    },
    { title: 'University', items: [{ label: 'Degree courses', icon: 'fa-building-columns', link: '/catalog' }] },
  ],
};

export const ROLE_LABEL: Readonly<Record<AppRole, string>> = {
  ROLE_STUDENT: 'Student',
  ROLE_PROFESSOR: 'Professor',
  ROLE_ADMIN: 'Administrator',
};
