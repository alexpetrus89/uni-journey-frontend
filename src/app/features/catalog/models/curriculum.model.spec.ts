import { Curriculum, curriculumYears } from './curriculum.model';

const course = (name: string, yearOfStudy: number, cfu = 6) => ({ name, yearOfStudy, cfu, semester: 1 });
const curriculum = (name: string, second: string): Curriculum => ({
  name, description: null, cfu: 24,
  courses: [course('physics', 1, 12), course(second, 2)],
  slots: [{ yearOfStudy: 2, semester: 2, cfu: 6, options: [] }],
});

describe('curriculumYears', () => {
  const systems = curriculum('Systems', 'databases');
  const automation = curriculum('Automation', 'robotics');

  it('puts courses and slots in their year and counts the CFU of both', () => {
    expect(curriculumYears(systems, [systems]).map((y) => [y.year, y.cfu, y.courses.length, y.slots.length])).toEqual([[1, 12, 1, 0], [2, 12, 1, 1]]);
  });

  it('marks the years that every curriculum shares', () => {
    expect(curriculumYears(systems, [systems, automation]).map((y) => y.shared)).toEqual([true, false]);
  });

  it('has nothing to compare when there is one curriculum', () => {
    expect(curriculumYears(systems, [systems]).some((y) => y.shared)).toBe(false);
  });
});
