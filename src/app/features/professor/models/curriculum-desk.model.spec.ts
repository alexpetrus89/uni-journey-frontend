import { CourseActivity, CurriculumDesk, DeskCourse, editorYears, groupCandidates } from './curriculum-desk.model';

const course = (id: string, yearOfStudy: number, semester: number, cfu = 6, activity: CourseActivity = 'TAUGHT'): DeskCourse =>
  ({ id, name: id, cfu, yearOfStudy, semester, activity });

describe('curriculum desk model', () => {
  const courses = [course('calculus', 1, 1, 12), course('chemistry', 1, 2), course('databases', 2, 1), course('networks', 2, 2), course('internship', 2, 2, 6, 'INTERNSHIP')];
  const desk: CurriculumDesk = { degreeCourse: 'D', graduationClass: 'MASTER', duration: 2, courses, curricula: [], drafts: [] };

  it('puts courses and slots in their year and counts only what is chosen', () => {
    const [first, second] = editorYears(desk, {
      name: 'A', description: '', courses: ['calculus', 'databases'],
      slots: [{ yearOfStudy: 2, semester: 2, cfu: 6, options: ['networks'] }, { yearOfStudy: 1, semester: 1, cfu: 9, options: [] }],
    }, new Map());

    expect(first.cfu).toBe(21);
    expect(first.courses.map((c) => [c.id, c.chosen])).toEqual([['calculus', true], ['chemistry', false]]);
    expect(first.slots[0].index).toBe(1);
    expect(second.cfu).toBe(12);
    expect(second.slots[0].options).toEqual(['networks']);
  });

  it('keeps the year of a course this curriculum teaches in another one', () => {
    const [first, second] = editorYears(desk, { name: 'A', description: '', courses: ['chemistry'], slots: [] }, new Map([['chemistry', 2]]));

    expect(first.courses.map((c) => c.id)).not.toContain('chemistry');
    expect(second.cfu).toBe(6);
  });

  it('offers for a group only taught courses that fit the place and not everybody takes', () => {
    const ids = (semester: number, chosen: string[] = []) =>
      groupCandidates(courses, { yearOfStudy: 2, semester, cfu: 6 }, chosen).map((c) => c.id);

    expect(ids(1)).toEqual(['databases']);
    expect(ids(2)).toEqual(['databases', 'networks']);
    expect(ids(2, ['databases'])).toEqual(['networks']);
  });
});
