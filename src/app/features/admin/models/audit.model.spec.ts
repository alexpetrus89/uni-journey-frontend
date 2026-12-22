import { actionLabel, actorRoleLabel, targetLabel } from './audit.model';

describe('audit labels', () => {
  it('names a known action, target and role', () => {
    expect(actionLabel('BOOK_APPEAL')).toBe('Book exam');
    expect(targetLabel('APPEAL')).toBe('exam session');
    expect(actorRoleLabel('PROFESSOR')).toBe('Professor');
  });

  it('spells out what this version does not know', () => {
    expect(actionLabel('NEW_ACTION')).toBe('New action');
    expect(targetLabel('EXAM_ROOM')).toBe('exam room');
    expect(actorRoleLabel('TUTOR')).toBe('tutor');
  });
});
