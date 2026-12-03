import { accountIdOf, addProfileRel, AccountView, degreeCourseName, profileRoles, removeProfileRel } from './account.model';

describe('account model', () => {
  it('reads roles with or without the ROLE_ prefix', () => {
    expect(profileRoles({ roles: ['ROLE_PROFESSOR', 'STUDENT'] })).toEqual(['PROFESSOR', 'STUDENT']);
  });

  it('names the profile relations like the backend', () => {
    expect(addProfileRel('STUDENT')).toBe('add-profile-student');
    expect(removeProfileRel('ADMIN')).toBe('remove-profile-admin');
  });

  it('takes the account id from the account link, falling back to the item id', () => {
    const linked = { id: 'p-1', _links: { account: { href: 'http://localhost:8080/api/v1/accounts/u-42' } } };
    expect(accountIdOf(linked)).toBe('u-42');
    expect(accountIdOf({ id: 'u-7' })).toBe('u-7');
  });

  it('reads the degree course as a name or an object', () => {
    const base = { id: 'u', username: 'u', firstName: 'A', lastName: 'B', taxCode: 'X', roles: ['ROLE_STUDENT'] };
    expect(degreeCourseName({ ...base, student: { register: 'S1', degreeCourse: 'Physics' } } as AccountView)).toBe('Physics');
    expect(degreeCourseName({ ...base, student: { register: 'S1', degreeCourse: { name: 'Maths' } } } as AccountView)).toBe('Maths');
    expect(degreeCourseName(base as AccountView)).toBeNull();
  });
});
