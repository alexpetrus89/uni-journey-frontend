import { landingUrl, needsRoleChoice, SessionUser } from './session.model';

describe('role choice', () => {
  const user = (roles: SessionUser['roles'], activeRole: SessionUser['activeRole']): SessionUser => ({ username: 'u', roles, activeRole });

  it('is needed only when signed in with no active role', () => {
    expect(needsRoleChoice(null)).toBe(false);
    expect(needsRoleChoice(user(['ROLE_ADMIN', 'ROLE_STUDENT'], null))).toBe(true);
    expect(needsRoleChoice(user(['ROLE_ADMIN', 'ROLE_STUDENT'], 'ROLE_STUDENT'))).toBe(false);
    expect(needsRoleChoice(user(['ROLE_STUDENT'], 'ROLE_STUDENT'))).toBe(false);
  });

  it('lands on the active home, the role choice or the public home', () => {
    expect(landingUrl(null)).toBe('/home');
    expect(landingUrl(user(['ROLE_PROFESSOR', 'ROLE_STUDENT'], 'ROLE_PROFESSOR'))).toBe('/user_professor/professor-home');
    expect(landingUrl(user(['ROLE_PROFESSOR', 'ROLE_STUDENT'], null))).toBe('/choose-role');
    expect(landingUrl(user([], null))).toBe('/home');
  });
});
