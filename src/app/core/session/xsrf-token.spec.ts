import { xsrfToken } from './xsrf-token';

describe('xsrfToken', () => {
  it('reads the cookie of the backend, and the old name when it is the only one', () => {
    expect(xsrfToken('theme=dark; __Host-XSRF-TOKEN=new; XSRF-TOKEN=old')).toBe('new');
    expect(xsrfToken('XSRF-TOKEN=a%3Db')).toBe('a=b');
    expect(xsrfToken('theme=dark')).toBeNull();
    expect(xsrfToken('')).toBeNull();
  });
});
