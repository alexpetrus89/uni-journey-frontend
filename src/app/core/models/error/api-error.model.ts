/**
 * Codici d'errore stabili restituiti dal backend (enum ErrorCode in
 * common/domain/exception). Decidere sempre in base al codice, mai sul testo.
 * NETWORK_ERROR e UNKNOWN_ERROR sono prodotti solo dal frontend.
 */
export type ErrorCode =
  | 'VALIDATION_FAILED' | 'MALFORMED_REQUEST' | 'DOMAIN_VALIDATION' | 'INVALID_REQUEST'
  | 'BUSINESS_RULE_VIOLATION' | 'MANDATORY_COURSE' | 'PREREQUISITE_NOT_ALLOWED'
  | 'AUTHENTICATION_REQUIRED' | 'INVALID_CREDENTIALS' | 'PASSWORD_EXPIRED' | 'CURRENT_PASSWORD_INVALID'
  | 'ACCOUNT_LOCKED' | 'ACCESS_DENIED' | 'CSRF_TOKEN_INVALID'
  | 'RESOURCE_NOT_FOUND'
  | 'USERNAME_TAKEN' | 'TAX_CODE_TAKEN' | 'PASSWORD_REUSED' | 'STATE_CONFLICT' | 'CONCURRENT_MODIFICATION'
  | 'METHOD_NOT_ALLOWED' | 'NOT_ACCEPTABLE' | 'UNSUPPORTED_MEDIA_TYPE' | 'PAYLOAD_TOO_LARGE' | 'REQUEST_REJECTED'
  | 'TOO_MANY_REQUESTS'
  // one account, many profiles
  | 'ROLE_NOT_GRANTED' | 'PROFILE_EXISTS' | 'LAST_PROFILE' | 'CONFLICT_OF_INTEREST' | 'EXAM_NOT_OPEN' | 'PREREQUISITES_MISSING'
  | 'EXTERNAL_DEGREE_REQUIRED' | 'EXTERNAL_DEGREE_NOT_VERIFIED'
  | 'CURRICULUM_NOT_READY' | 'CURRICULUM_NAME_TAKEN' | 'LAST_CURRICULUM'
  | 'SELF_ACTION_FORBIDDEN' | 'SELF_REGISTRATION_NOT_ALLOWED' | 'ACCOUNT_EXISTS'
  | 'INVALID_INVITATION'
  | 'ATTACHMENT_REJECTED'
  // restart / shutdown of the server
  | 'SYSTEM_PIN_INVALID' | 'SYSTEM_PIN_LOCKED' | 'SYSTEM_PIN_NOT_CONFIGURED'
  | 'SUPER_ADMIN_PROTECTED'
  // second factor of the administrators
  | 'SECOND_FACTOR_REQUIRED' | 'SECOND_FACTOR_SETUP_REQUIRED' | 'SECOND_FACTOR_STEP_UP' | 'SECOND_FACTOR_INVALID'
  | 'SECOND_FACTOR_LAST' | 'SECOND_FACTOR_TOO_MANY_PASSKEYS'
  | 'SECOND_FACTOR_LOCKED' | 'SECOND_FACTOR_NOT_CONFIGURED'
  | 'UPSTREAM_ERROR' | 'SERVICE_UNAVAILABLE' | 'INTERNAL_ERROR' | 'CORRUPTED_STATE'
  | 'NETWORK_ERROR' | 'UNKNOWN_ERROR';

/** Corpo RFC 9457 (application/problem+json) inviato dal backend. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: ErrorCode;
  traceId?: string;
  timestamp?: string;
  errors?: Record<string, string>;
  /**
   * The error interceptor already told the user (global banner, or redirect to the sign-in
   * page): the page should not show it again. See localErrorMessage().
   */
  shownGlobally?: boolean;
}

/**
 * Errore normalizzato che i componenti ricevono dall'errorInterceptor.
 * `message` e' il `detail` del ProblemDetail, o il testo tradotto del codice quando il backend manda
 * solo il titolo generico (vedi error-messages.ts).
 */
export interface ApiError {
  status: number;
  code: ErrorCode;
  title: string;
  message: string;
  path?: string;
  traceId?: string;
  timestamp?: string;
  errors?: Record<string, string>;
  /**
   * The error interceptor already told the user (global banner, or redirect to the sign-in
   * page): the page should not show it again. See localErrorMessage().
   */
  shownGlobally?: boolean;
}
