import { coursesByDegree, TeachingCourse } from './teaching.model';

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
