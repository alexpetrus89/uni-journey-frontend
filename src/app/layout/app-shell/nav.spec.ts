import { allows } from '../../core/session/admin-access.model';
import { NAV_BY_ROLE, VAULT_UI_URL, visibleNav } from './nav';

describe('admin sidebar', () => {
  const links = (can: Parameters<typeof visibleNav>[1]) =>
    visibleNav(NAV_BY_ROLE.ROLE_ADMIN, can).flatMap((s) => s.items.map((i) => i.link));

  it('shows the super admin every item, Vault included', () => {
    const all = links((r) => allows({ accountId: '1', superAdmin: true, permissions: [], superAdminAccountId: '1' }, r));
    expect(all).toContain('/user_admin/users/admins');
    expect(all).toContain(VAULT_UI_URL);
    expect(all).toContain('/user_admin/server');
  });

  it('shows another admin only the granted panels and drops empty sections', () => {
    const access = { accountId: '2', superAdmin: false, permissions: ['AUDIT_LOG'] as const, superAdminAccountId: null };
    const sections = visibleNav(NAV_BY_ROLE.ROLE_ADMIN, (r) => allows(access, r));
    const shown = sections.flatMap((s) => s.items.map((i) => i.link));

    expect(shown).toContain('/user_admin/audit');
    expect(shown).toContain('/user_admin/admin-home');
    expect(shown).not.toContain('/user_admin/users/admins');
    expect(shown).not.toContain(VAULT_UI_URL);
    expect(shown).not.toContain('/user_admin/server');
    expect(sections.every((s) => s.items.length > 0)).toBe(true);
  });
});

describe('professor sidebar', () => {
  const links = (holds: (duty: string) => boolean) =>
    visibleNav(NAV_BY_ROLE.ROLE_PROFESSOR, () => false, holds).flatMap((s) => s.items.map((i) => i.link));

  it('shows the curricula only to who looks after them', () => {
    expect(links(() => false)).not.toContain('/user_professor/curricula');
    expect(links((duty) => duty === 'CURRICULA')).toContain('/user_professor/curricula');
    expect(links((duty) => duty === 'DEGREE_CHANGES')).not.toContain('/user_professor/credit-recognitions');
    expect(links((duty) => duty === 'CREDIT_RECOGNITIONS')).toContain('/user_professor/credit-recognitions');
    expect(links(() => false)).toContain('/user_professor/appeals');
  });
});
