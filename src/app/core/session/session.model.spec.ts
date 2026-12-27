import { landingUrl, needsRoleChoice, needsSecondFactor, secondFactorFirst, SessionUser } from './session.model';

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

describe('second factor', () => {
  const admin: SessionUser = { username: 'a', roles: ['ROLE_ADMIN'], activeRole: null, secondFactor: 'REQUIRED' };

  it('comes first for an account that is only administrator', () => {
    for (const secondFactor of ['REQUIRED', 'SETUP_REQUIRED'] as const) {
      const user: SessionUser = { ...admin, secondFactor };
      expect(needsSecondFactor(user)).toBe(true);
      expect(needsRoleChoice(user)).toBe(false);
      expect(landingUrl(user)).toBe('/second-factor');
    }
    expect(landingUrl({ ...admin, activeRole: 'ROLE_ADMIN', secondFactor: 'PROVED' })).toBe('/user_admin/admin-home');
  });

  it('is asked only for ADMIN when the account has other roles', () => {
    const user: SessionUser = { ...admin, roles: ['ROLE_ADMIN', 'ROLE_STUDENT'] };
    expect(needsSecondFactor(user)).toBe(false);
    expect(landingUrl(user)).toBe('/choose-role');
    expect(secondFactorFirst(user, 'ROLE_ADMIN')).toBe(true);
    expect(secondFactorFirst(user, 'ROLE_STUDENT')).toBe(false);
    expect(secondFactorFirst({ ...user, secondFactor: 'PROVED' }, 'ROLE_ADMIN')).toBe(false);
  });
});
