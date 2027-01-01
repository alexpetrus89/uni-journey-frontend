import { ApiError, ErrorCode } from './api-error.model';

/**
 * Text of each error code in the user's language. The backend writes its messages in English;
 * when its `detail` is only the generic title of the code (always for 401, 403 and 5xx, which
 * expose no detail) the frontend shows this text instead. A specific backend detail, such as a
 * business rule explained in words, is kept as it comes.
 */
const MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_FAILED: $localize`Some fields are not valid.`,
  MALFORMED_REQUEST: $localize`The request is not valid.`,
  DOMAIN_VALIDATION: $localize`The data entered is not valid.`,
  INVALID_REQUEST: $localize`The request is not valid.`,
  INVALID_INVITATION: $localize`The invitation code is invalid or has expired.`,
  ATTACHMENT_REJECTED: $localize`This file can't be attached: only PDF, JPG and PNG up to 5 MB, five at most.`,
  BUSINESS_RULE_VIOLATION: $localize`This operation is not allowed.`,
  MANDATORY_COURSE: $localize`A mandatory course cannot be replaced.`,
  AUTHENTICATION_REQUIRED: $localize`Sign in to continue.`,
  INVALID_CREDENTIALS: $localize`The username or password is not correct.`,
  PASSWORD_EXPIRED: $localize`Your password has expired. Choose a new one.`,
  CURRENT_PASSWORD_INVALID: $localize`The current password is not correct.`,
  ACCOUNT_LOCKED: $localize`The account is locked.`,
  ACCESS_DENIED: $localize`You do not have permission to perform this action.`,
  CSRF_TOKEN_INVALID: $localize`Your session has expired. Please reload the page and try again.`,
  SELF_REGISTRATION_NOT_ALLOWED: $localize`Public registration is not allowed for this role.`,
  ROLE_NOT_GRANTED: $localize`This account does not have the requested role.`,
  SELF_ACTION_FORBIDDEN: $localize`Administrators cannot change their own account.`,
  SYSTEM_PIN_INVALID: $localize`Wrong PIN.`,
  SYSTEM_PIN_LOCKED: $localize`Too many wrong PINs: try again in 15 minutes.`,
  SUPER_ADMIN_PROTECTED: $localize`The super admin keeps every permission and cannot be removed.`,
  SYSTEM_PIN_NOT_CONFIGURED: $localize`No system PIN is configured on the server.`,
  SECOND_FACTOR_REQUIRED: $localize`Confirm your identity with the second step to continue.`,
  SECOND_FACTOR_SETUP_REQUIRED: $localize`Set up two-step verification to continue.`,
  SECOND_FACTOR_STEP_UP: $localize`Nothing was done: this action needs a new verification code.`,
  SECOND_FACTOR_INVALID: $localize`The code is not correct, or it has already been used.`,
  SECOND_FACTOR_LAST: $localize`It is the only second step you have: add another one first.`,
  SECOND_FACTOR_TOO_MANY_PASSKEYS: $localize`You already have 10 passkeys: remove one first.`,
  SECOND_FACTOR_LOCKED: $localize`Too many wrong codes: try again in 15 minutes.`,
  SECOND_FACTOR_NOT_CONFIGURED: $localize`Two-step verification is not configured on the server.`,
  RESOURCE_NOT_FOUND: $localize`The requested item was not found.`,
  USERNAME_TAKEN: $localize`This username is already taken.`,
  TAX_CODE_TAKEN: $localize`This tax code is already registered.`,
  PASSWORD_REUSED: $localize`This password was used recently. Choose a different one.`,
  STATE_CONFLICT: $localize`This operation is not allowed in the current state.`,
  CONCURRENT_MODIFICATION: $localize`Someone else changed this item in the meantime. Reload the page to see the latest version, then try again.`,
  PROFILE_EXISTS: $localize`The account already has this profile.`,
  LAST_PROFILE: $localize`The last profile of an account cannot be removed.`,
  PREREQUISITES_MISSING: $localize`You must pass the prerequisites of this exam first.`,
  PREREQUISITE_NOT_ALLOWED: $localize`This course can't come first: it is taught later, or it already needs this one and neither exam could ever be taken.`,
  EXAM_NOT_OPEN: $localize`You can sit this exam only after the lectures of its semester.`,
  EXTERNAL_DEGREE_REQUIRED: $localize`A master needs a bachelor's degree: tell us which one you hold.`,
  EXTERNAL_DEGREE_NOT_VERIFIED: $localize`The administration still has to verify the degree you declared.`,
  CURRICULUM_NOT_READY: $localize`The curriculum does not respect every rule yet.`,
  CURRICULUM_NAME_TAKEN: $localize`This degree course already has a curriculum or a draft with this name.`,
  LAST_CURRICULUM: $localize`At least one curriculum must stay available.`,
  CONFLICT_OF_INTEREST: $localize`A professor cannot study the courses they teach.`,
  ACCOUNT_EXISTS: $localize`An account with these details already exists.`,
  METHOD_NOT_ALLOWED: $localize`The request was rejected.`,
  NOT_ACCEPTABLE: $localize`The request was rejected.`,
  UNSUPPORTED_MEDIA_TYPE: $localize`The request was rejected.`,
  PAYLOAD_TOO_LARGE: $localize`The data sent is too large.`,
  REQUEST_REJECTED: $localize`The request was rejected.`,
  TOO_MANY_REQUESTS: $localize`Too many requests. Please wait and try again.`,
  UPSTREAM_ERROR: $localize`An external service is not responding. Try again later.`,
  SERVICE_UNAVAILABLE: $localize`The service is temporarily unavailable. Try again in a few moments.`,
  INTERNAL_ERROR: $localize`An unexpected error occurred.`,
  CORRUPTED_STATE: $localize`An unexpected error occurred.`,
  NETWORK_ERROR: $localize`Cannot reach the server.`,
  UNKNOWN_ERROR: $localize`Unexpected error occurred`,
};

export function messageForCode(code: ErrorCode): string {
  return MESSAGES[code];
}

/**
 * What a page shows for an error: nothing when the error interceptor has already shown it in
 * the global banner (or sent the user to the sign-in page), so the user never reads it twice;
 * otherwise the page's own text for the code, the backend message, or the fallback.
 */
export function localErrorMessage(
  err: ApiError | null | undefined,
  fallback: string,
  messages?: Partial<Record<ErrorCode, string>>,
): string | null {
  if (err?.shownGlobally) return null;
  return (err?.code ? messages?.[err.code] : undefined) ?? err?.message ?? fallback;
}

/**
 * The new password was refused by a rule the page cannot check (the list of common passwords, the name of
 * the application); null for any other error. The rules the page knows are checked before sending.
 */
export function refusedPassword(err: ApiError | null | undefined): string | null {
  const refused = err?.code === 'VALIDATION_FAILED' && (err.errors?.['password'] ?? err.errors?.['newPassword']);
  return refused ? $localize`This password is too common, or contains the name of UniJourney. Choose another one.` : null;
}
