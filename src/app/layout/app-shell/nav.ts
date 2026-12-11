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
    { title: null, items: [{ label: $localize`Overview`, icon: 'fa-house', link: '/user_student/student-home', exact: true }] },
    {
      title: $localize`Studies`,
      items: [
        { label: $localize`Study plan`, icon: 'fa-list-check', link: '/study_plan/read' },
        { label: $localize`Booklet`, icon: 'fa-book', link: '/user_student/examinations/booklet' },
        { label: $localize`Careers`, icon: 'fa-graduation-cap', link: '/user_student/careers' },
      ],
    },
    {
      title: $localize`Exams`,
      items: [
        { label: $localize`Book an exam`, icon: 'fa-calendar-plus', link: '/user_student/examinations/appeals/available' },
        { label: $localize`My bookings`, icon: 'fa-calendar-check', link: '/user_student/examinations/appeals/booked' },
        { label: $localize`Results`, icon: 'fa-square-poll-vertical', link: '/user_student/examinations/outcomes' },
      ],
    },
    { title: $localize`University`, items: [{ label: $localize`Degree courses`, icon: 'fa-building-columns', link: '/catalog' }] },
  ],
  ROLE_PROFESSOR: [
    { title: null, items: [{ label: $localize`Overview`, icon: 'fa-house', link: '/user_professor/professor-home', exact: true }] },
    { title: $localize`Teaching`, items: [{ label: $localize`Exam appeals`, icon: 'fa-calendar-days', link: '/user_professor/appeals' }] },
    { title: $localize`University`, items: [{ label: $localize`Degree courses`, icon: 'fa-building-columns', link: '/catalog' }] },
  ],
  ROLE_ADMIN: [
    { title: null, items: [{ label: $localize`Overview`, icon: 'fa-house', link: '/user_admin/admin-home', exact: true }] },
    {
      title: $localize`Accounts`,
      items: [
        { label: $localize`Students`, icon: 'fa-user-graduate', link: '/user_admin/users/students' },
        { label: $localize`Professors`, icon: 'fa-chalkboard-user', link: '/user_admin/users/professors' },
        { label: $localize`Administrators`, icon: 'fa-user-shield', link: '/user_admin/users/admins' },
        { label: $localize`New staff account`, icon: 'fa-user-plus', link: '/user_admin/users/new' },
        { label: $localize`Locked accounts`, icon: 'fa-user-lock', link: '/user_admin/locked-accounts' },
      ],
    },
    {
      title: $localize`System`,
      items: [
        { label: $localize`Blocked IPs`, icon: 'fa-shield-halved', link: '/user_admin/blocked-ips' },
        { label: $localize`Monitoring`, icon: 'fa-chart-line', link: '/user_admin/monitoring' },
        { label: $localize`Message broker`, icon: 'fa-tower-broadcast', link: '/user_admin/message-broker' },
        { label: $localize`Audit log`, icon: 'fa-clipboard-list', link: '/user_admin/audit' },
        { label: $localize`Server`, icon: 'fa-power-off', link: '/user_admin/server' },
      ],
    },
    { title: $localize`University`, items: [{ label: $localize`Degree courses`, icon: 'fa-building-columns', link: '/catalog' }] },
  ],
};

export const ROLE_LABEL: Readonly<Record<AppRole, string>> = {
  ROLE_STUDENT: 'Student',
  ROLE_PROFESSOR: 'Professor',
  ROLE_ADMIN: 'Administrator',
};
