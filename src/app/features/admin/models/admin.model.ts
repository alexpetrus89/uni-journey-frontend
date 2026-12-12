import { HalResource } from '../../../core/hal/hal.model';
import { AdminPermission } from '../../../core/session/admin-access.model';

/** Kinds of account an administrator manages; each maps to a REST collection. */
export type UserKind = 'students' | 'professors' | 'admins';

export const USER_KINDS: readonly { kind: UserKind; label: string; icon: string }[] = [
  { kind: 'students', label: $localize`Students`, icon: 'fa-user-graduate' },
  { kind: 'professors', label: $localize`Professors`, icon: 'fa-chalkboard-user' },
  { kind: 'admins', label: $localize`Administrators`, icon: 'fa-user-shield' },
];

export interface PageResult<T> {
  readonly content: readonly T[];
  readonly totalElements: number;
}

/**
 * Fields shared by StudentView, ProfessorView and AdminView: one profile of an account
 * (HAL: links `self`, `delete`, `account` → /accounts/{userId}).
 */
export interface ManagedUser extends HalResource {
  readonly id: string;
  readonly username: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly age: number | null;
  readonly phone: string | null;
  readonly city: string | null;
  readonly country: string | null;
  // per-kind identifiers
  readonly register?: string;
  readonly professorCode?: string;
  readonly adminCode?: string;
  readonly degreeCourse?: { readonly name?: string } | null;
}

export function userCode(u: ManagedUser): string {
  return u.register ?? u.professorCode ?? u.adminCode ?? '—';
}

/** An admin of the list (backend AdminView): the super admin has every permission. */
export interface ManagedAdmin extends ManagedUser {
  readonly superAdmin: boolean;
  readonly permissions: readonly AdminPermission[];
}

/**
 * Account data of POST /professors (backend StaffAccountRequest) and, with the permissions, of
 * POST /admins (NewAdminRequest). No password: the new user
 * chooses it from the link the backend sends by e-mail.
 */
export interface StaffRegistrationRequest {
  username: string;
  firstName: string;
  lastName: string;
  dob: string;
  taxCode: string;
  street: string;
  city: string;
  country: string;
  zip: string;
  phone: string;
  role: 'PROFESSOR' | 'ADMIN';
  /** ADMIN only: the panels the new admin may use, chosen by the super admin. */
  permissions?: readonly AdminPermission[];
}

export interface RegistrationResponse {
  readonly id: string;
  readonly username: string;
  readonly role: string;
  readonly message: string;
  readonly referenceCode: string;
}

/** POST /professors/invitations (backend ProfessorInvitationView). */
export interface ProfessorInvitation {
  readonly code: string;
  readonly email: string;
  readonly expiresAt: string; // ISO instant
}
