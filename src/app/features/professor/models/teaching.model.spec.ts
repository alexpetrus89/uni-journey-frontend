import { AppealOutcome, coursesByDegree, resultFigures, TeachingCourse } from './teaching.model';

const course = (name: string, degreeCourseName: string, yearOfStudy: number) => ({ id: name, name, degreeCourseName, yearOfStudy }) as TeachingCourse;

describe('coursesByDegree', () => {
  it('groups by degree course, each ordered by year and name', () => {
    const groups = coursesByDegree([course('optics', 'Physics', 2), course('logic', 'Informatics', 1), course('waves', 'Physics', 1), course('algebra', 'Physics', 2)]);

    expect(groups.map((g) => [g.name, g.courses.map((c) => c.name)])).toEqual([
      ['Informatics', ['logic']],
      ['Physics', ['waves', 'algebra', 'optics']],
    ]);
  });
});

describe('resultFigures', () => {
  const row = (grade: number, change: Partial<AppealOutcome> = {}) => ({ graded: true, present: true, grade, ...change }) as AppealOutcome;

  it('counts absent and failed students as graded, and averages the passing grades only', () => {
    expect(resultFigures([row(30), row(24), row(14), row(0, { present: false }), row(0, { graded: false })])).toEqual({ graded: 4, passed: 2, average: 27 });
  });

  it('has no average before the first passing grade', () => {
    expect(resultFigures([row(14)]).average).toBeNull();
  });
});
