import { computeBookletSummary, Examination } from './examination.model';

const exam = (grade: number, courseCfu: number, withHonors = false): Examination =>
  ({ courseName: `c${grade}${courseCfu}`, courseCfu, grade, withHonors, date: '2026-01-01', degreeCourseName: 'Informatica' });

describe('computeBookletSummary', () => {
  it('weights the average by CFU and converts it to the 110 scale', () => {
    // (30*12 + 24*6) / 18 = 28
    const summary = computeBookletSummary([exam(30, 12, true), exam(24, 6)]);
    expect(summary).toEqual({ exams: 2, totalCfu: 18, weightedAverage: 28, graduationBase: 102.67, honours: 1 });
  });

  it('is all zeros for an empty booklet', () => {
    expect(computeBookletSummary([])).toEqual({ exams: 0, totalCfu: 0, weightedAverage: 0, graduationBase: 0, honours: 0 });
  });
});
