import { Career, careerProgress, currentCareer, finalGradeLabel } from './career.model';

function career(overrides: Partial<Career> = {}): Career {
  return {
    careerId: 'c1',
    register: '100001',
    degreeCourse: { id: 'd1', name: 'INGEGNERIA INFORMATICA', graduationClass: 'BACHELOR', duration: 3 },
    status: 'ACTIVE',
    current: true,
    enrolledOn: '2023-09-15',
    graduatedOn: null,
    finalGrade: null,
    finalHonors: false,
    earnedCfu: 90,
    totalCfu: 180,
    ...overrides,
  };
}

describe('career model', () => {
  it('computes the share of CFU earned', () => {
    expect(careerProgress(career())).toBe(50);
    expect(careerProgress(career({ earnedCfu: 200 }))).toBe(100);
    expect(careerProgress(career({ totalCfu: null }))).toBe(0);
  });

  it('labels the final grade only for a completed career', () => {
    expect(finalGradeLabel(career())).toBeNull();
    expect(finalGradeLabel(career({ status: 'GRADUATED', finalGrade: 104 }))).toBe('104/110');
    expect(finalGradeLabel(career({ status: 'GRADUATED', finalGrade: 110, finalHonors: true }))).toContain('110/110');
  });

  it('finds the current career', () => {
    const old = career({ careerId: 'old', current: false, status: 'GRADUATED' });
    const now = career({ careerId: 'now' });
    expect(currentCareer([now, old])?.careerId).toBe('now');
    expect(currentCareer([old])).toBeUndefined();
  });
});
