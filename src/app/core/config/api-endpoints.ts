import { environment } from "../../../environments/environment";

const BASE = environment.apiBaseUrl;

export const API = {
  auth: {
    login:   `${BASE}/auth/login`,
    logout:  `${BASE}/auth/logout`,
    me:      `${BASE}/auth/me`,
    profile: `${BASE}/auth/profile`,
    activeRole: `${BASE}/auth/active-role`,
    secondFactor: `${BASE}/auth/second-factor`,
    blockedIps: `${BASE}/auth/blocked-ips`,
    google: `/oauth2/authorization/google`,
    github: `/oauth2/authorization/github`
  },
  me: {
    studentProfile:   `${BASE}/me/profiles/student`,
    professorProfile: `${BASE}/me/profiles/professor`,
    account:          `${BASE}/me/account`,
    contact:          `${BASE}/me/account/contact`,
    password:         `${BASE}/me/password`,
    dataExport:       `${BASE}/me/data-export`,
    adminAccess:      `${BASE}/me/admin-access`,
    secondFactor:     `${BASE}/me/second-factor`,
  },
  accounts: `${BASE}/accounts`,
  /** Student careers: the logged-in student's (GET, POST to enroll in a master). */
  careers: `${BASE}/student/careers`,
  /** The bachelor's degree of another university the student declared. */
  externalDegree: `${BASE}/student/external-degree`,
  /** The student's requests to change degree course, and where they may ask to go. */
  degreeChanges: {
    mine:         `${BASE}/student/degree-changes`,
    destinations: `${BASE}/student/degree-changes/destinations`,
  },
  /** The files on the credits already earned, opened by enrolling in a second master. */
  creditRecognitions: `${BASE}/student/credit-recognitions`,
  /** Admin: students; careers of one at `${students}/{id}/careers`. */
  students: `${BASE}/students`,
  auditEvents: `${BASE}/audit-events`,
  system: {
    websocket: `${BASE}/system/websocket`,
    restart: `${BASE}/system/restart`,
    shutdown: `${BASE}/system/shutdown`,
    vault: `${BASE}/system/vault/authorize`,
  },
  clientErrors: `${BASE}/client-errors`,
  registration: {
    register: `${BASE}/registration`,
    activation: `${BASE}/registration/activation`,
  },
  csrf: {
    csrf: `${BASE}/csrf`
  },
  password: {
    forgot: `${BASE}/password/forgot`,
    reset: `${BASE}/password/reset`,
    policy: `${BASE}/password/policy`
  },
  notification: {
    notification: `${BASE}/notification`,
    read: `${BASE}/notification/read`,
    read_all: `${BASE}/notification/read/all`,
  },
  degreeCourse: {
    catalog: `${BASE}/degree-course/catalog`,
  },
  /** The university: public, read before the first page. */
  institution: {
    profile: `${BASE}/institution`,
    logo: `${BASE}/institution/logo`,
    notices: `${BASE}/institution/notices`,
  },
  curricula: `${BASE}/curricula`,
  course: {
    readPublic: `${BASE}/course/read/public`,
  },
  teaching: {
    courses: `${BASE}/teaching/courses`,
    appeals: `${BASE}/teaching/appeals`,
    /** What the administrators entrusted to the professor, and the desk where they write the curricula. */
    duties: `${BASE}/teaching/duties`,
    curricula: `${BASE}/teaching/curricula`,
    degreeChanges: `${BASE}/teaching/degree-changes`,
    creditRecognitions: `${BASE}/teaching/credit-recognitions`,
  },
  admin: {
    students:   `${BASE}/students`,
    externalDegrees: `${BASE}/students/external-degrees`,
    professors: `${BASE}/professors`,
    admins:     `${BASE}/admins`,
    courses:    `${BASE}/courses`,
    prerequisites: `${BASE}/prerequisites`,
    regulations: `${BASE}/regulations`,
    institution: `${BASE}/institution-settings`,
    institutionNotices: `${BASE}/institution-settings/notices`,
    professorDuties: `${BASE}/professor-duties`,
  },
  study_plan: {
    study_plan: `${BASE}/study-plan`,
    courses: `${BASE}/study-plan/courses`,
    swap: `${BASE}/study-plan/swap`
  }
};
