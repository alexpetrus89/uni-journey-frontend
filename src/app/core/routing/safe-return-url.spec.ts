import { safeReturnUrl } from './safe-return-url';

describe('safeReturnUrl', () => {
  it('keeps paths inside the app', () => {
    expect(safeReturnUrl('/study_plan/read')).toBe('/study_plan/read');
  });

  it('drops external, protocol-relative, sign-in and role-choice URLs', () => {
    for (const url of ['https://evil.example', '//evil.example', '/login?x=1', '/choose-role', '', undefined, null]) {
      expect(safeReturnUrl(url)).toBeNull();
    }
  });
});
