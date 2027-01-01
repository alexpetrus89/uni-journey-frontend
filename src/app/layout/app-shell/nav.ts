import { AdminRequirement } from '../../core/session/admin-access.model';
import { Duty } from '../../core/session/professor-duty.model';
import { AppRole } from '../../core/session/session.model';

export interface NavItem {
  readonly label: string;
  readonly icon: string;
  readonly link: string;
  readonly queryParams?: Readonly<Record<string, string>>;
  /** Highlight only on an exact URL match (section homes). */
  readonly exact?: boolean;
  /** Admin items: the permission (or 'SUPER') the item needs; hidden without it. */
  readonly requires?: AdminRequirement | readonly AdminRequirement[];
  /** Professor items: the duty the item needs, for any degree course; hidden without it. */
  readonly duty?: Duty;
  /** A page outside the Angular app (nginx), opened with a full load. */
  readonly external?: boolean;
}

export interface NavSection {
  readonly title: string | null;
  readonly items: readonly NavItem[];
}

/** Vault UI, served by nginx to the super admin's session only. */
export const VAULT_UI_URL = '/vault/';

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
        { label: $localize`My requests`, icon: 'fa-folder-open', link: '/user_student/requests' },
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
    {
      title: $localize`Teaching`,
      items: [
        { label: $localize`Exam appeals`, icon: 'fa-calendar-days', link: '/user_professor/appeals' },
        { label: $localize`Curricula`, icon: 'fa-layer-group', link: '/user_professor/curricula', duty: 'CURRICULA' },
        { label: $localize`Changes of degree course`, icon: 'fa-folder-open', link: '/user_professor/degree-changes', duty: 'DEGREE_CHANGES' },
        { label: $localize`Credits already earned`, icon: 'fa-award', link: '/user_professor/credit-recognitions', duty: 'CREDIT_RECOGNITIONS' },
      ],
    },
    { title: $localize`University`, items: [{ label: $localize`Degree courses`, icon: 'fa-building-columns', link: '/catalog' }] },
  ],
  ROLE_ADMIN: [
    { title: null, items: [{ label: $localize`Overview`, icon: 'fa-house', link: '/user_admin/admin-home', exact: true }] },
    {
      title: $localize`Accounts`,
      items: [
        { label: $localize`Students`, icon: 'fa-user-graduate', link: '/user_admin/users/students', requires: 'STUDENTS' },
        { label: $localize`Degrees of other universities`, icon: 'fa-graduation-cap', link: '/user_admin/external-degrees', requires: 'STUDENTS' },
        { label: $localize`Professors`, icon: 'fa-chalkboard-user', link: '/user_admin/users/professors', requires: 'PROFESSORS' },
        { label: $localize`Administrators`, icon: 'fa-user-shield', link: '/user_admin/users/admins', requires: 'SUPER' },
        { label: $localize`New staff account`, icon: 'fa-user-plus', link: '/user_admin/users/new', requires: ['ACCOUNT_CREATION', 'SUPER'] },
        { label: $localize`Locked accounts`, icon: 'fa-user-lock', link: '/user_admin/locked-accounts', requires: 'ACCOUNTS' },
      ],
    },
    {
      title: $localize`Teaching`,
      items: [
        { label: $localize`Course management`, icon: 'fa-person-chalkboard', link: '/user_admin/courses', requires: 'PROFESSORS' },
        { label: $localize`Prerequisites`, icon: 'fa-diagram-project', link: '/user_admin/prerequisites', requires: 'PREREQUISITES' },
        { label: $localize`Regulations`, icon: 'fa-scale-balanced', link: '/user_admin/regulations', requires: 'REGULATIONS' },
      ],
    },
    {
      title: $localize`System`,
      items: [
        { label: $localize`University profile`, icon: 'fa-landmark', link: '/user_admin/institution', requires: 'INSTITUTION' },
        { label: $localize`Blocked IPs`, icon: 'fa-shield-halved', link: '/user_admin/blocked-ips', requires: 'BLOCKED_IPS' },
        { label: $localize`Monitoring`, icon: 'fa-chart-line', link: '/user_admin/monitoring', requires: 'MONITORING' },
        { label: $localize`Message broker`, icon: 'fa-tower-broadcast', link: '/user_admin/message-broker', requires: 'MESSAGE_BROKER' },
        { label: $localize`Audit log`, icon: 'fa-clipboard-list', link: '/user_admin/audit', requires: 'AUDIT_LOG' },
        { label: $localize`Server`, icon: 'fa-power-off', link: '/user_admin/server', requires: 'SERVER' },
        { label: $localize`Secrets (Vault)`, icon: 'fa-vault', link: VAULT_UI_URL, requires: 'SUPER', external: true },
      ],
    },
    { title: $localize`University`, items: [{ label: $localize`Degree courses`, icon: 'fa-building-columns', link: '/catalog' }] },
  ],
};

export const ROLE_LABEL: Readonly<Record<AppRole, string>> = {
  ROLE_STUDENT: $localize`Student`,
  ROLE_PROFESSOR: $localize`Professor`,
  ROLE_ADMIN: $localize`Administrator`,
};

/** The sections with only the items the admin's permissions or the professor's duties open; sections left empty disappear. */
export function visibleNav(
  sections: readonly NavSection[],
  can: (requirement: AdminRequirement) => boolean,
  holds: (duty: Duty) => boolean = () => false,
): readonly NavSection[] {
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (item.duty && !holds(item.duty)) return false;
        if (!item.requires) return true;
        const anyOf: readonly AdminRequirement[] = Array.isArray(item.requires) ? item.requires : [item.requires as AdminRequirement];
        return anyOf.some(can);
      }),
    }))
    .filter((section) => section.items.length > 0);
}
