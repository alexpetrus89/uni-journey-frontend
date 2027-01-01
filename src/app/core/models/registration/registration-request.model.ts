import { ExternalDegree } from '../../../shared/external-degree/external-degree.model';

export type RoleType = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export interface BaseRegistrationRequest {
  username: string;
  firstName: string;
  lastName: string;
  dob: string;
  /** The tax code, or the document of another country (see personal-id.ts). */
  taxCode: string;
  street: string;
  city: string;
  country: string;
  zip: string;
  phone: string;
  role: RoleType;
}

export interface StudentRegistrationRequest extends BaseRegistrationRequest {
  role: 'STUDENT';
  degreeCourse: string | null;
  ordering: string;
  /** Name of the curriculum; null when the degree course has none. */
  curriculum: string | null;
  /** For a master: the bachelor's degree taken elsewhere. */
  externalDegree: ExternalDegree | null;
}

/** Il professore si registra solo con il codice monouso ricevuto da un admin. */
export interface ProfessorRegistrationRequest extends BaseRegistrationRequest {
  role: 'PROFESSOR';
  invitationCode: string;
}

/**
 * Gli admin non si registrano dal form pubblico: li crea un altro admin
 * (POST /api/v1/admins). Il backend rifiuta role = ADMIN con 403.
 */
export type RegistrationRequest =
  | StudentRegistrationRequest
  | ProfessorRegistrationRequest;

/** Body of POST /registration/activation: the token from the e-mail link and the chosen password. */
export interface ActivationRequest {
  token: string;
  password: string;
  confirm: string;
}

/** 202 of POST /registration: the same answer whatever is already registered. */
export interface RegistrationRequested {
  message: string;
}
