import { HttpContextToken } from '@angular/common/http';

/**
 * Set on a request whose page shows every error itself (the sign-in page): the error
 * interceptor shows no global banner, so the user reads one message. Reports still go out.
 */
export const HANDLES_ERRORS_LOCALLY = new HttpContextToken<boolean>(() => false);
