import { environment } from "../../../environments/environment";

const BASE = environment.apiBaseUrl;

export const API = {
  auth: {
    login:   `${BASE}/auth/login`,
    logout:  `${BASE}/auth/logout`,
    me:      `${BASE}/auth/me`,
    profile: `${BASE}/auth/profile`,
    google: `/oauth2/authorization/google`,
    github: `/oauth2/authorization/github`
  },
  registration: {
    register: `${BASE}/registration`,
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
  course: {
    readPublic: `${BASE}/course/read/public`,
  },
  teaching: {
    courses: `${BASE}/teaching/courses`,
    appeals: `${BASE}/teaching/appeals`,
  },
  admin: {
    students:   `${BASE}/students`,
    professors: `${BASE}/professors`,
    admins:     `${BASE}/admins`,
  },
  study_plan: {
    study_plan: `${BASE}/study-plan`,
    courses: `${BASE}/study-plan/courses`,
    swap: `${BASE}/study-plan/swap`
  }
};
