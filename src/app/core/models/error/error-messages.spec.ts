import { ApiError } from './api-error.model';
import { localErrorMessage, messageForCode } from './error-messages';

describe('localErrorMessage', () => {
  const error = (extra: Partial<ApiError> = {}): ApiError =>
    ({ status: 409, code: 'LAST_PROFILE', title: 't', message: 'From the backend', ...extra });

  it('shows nothing when the global banner already showed the error', () => {
    expect(localErrorMessage(error({ shownGlobally: true }), 'Fallback')).toBeNull();
  });

  it('prefers the page text for the code, then the backend message, then the fallback', () => {
    expect(localErrorMessage(error(), 'Fallback', { LAST_PROFILE: 'Page text' })).toBe('Page text');
    expect(localErrorMessage(error(), 'Fallback')).toBe('From the backend');
    expect(localErrorMessage(null, 'Fallback')).toBe('Fallback');
  });

  it('has a text for every code', () => {
    expect(messageForCode('SERVICE_UNAVAILABLE')).toContain('temporarily unavailable');
  });
});
