export type RoleType = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export interface BaseRegistrationRequest {
  username: string;
  password: string;
  confirm: string;
  firstName: string;
  lastName: string;
  dob: string;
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
