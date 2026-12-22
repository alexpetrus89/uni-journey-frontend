import { Examination } from '../../examinations/models/examination.model';
import { StudyPlanCourse } from '../../study_plan/models/study-plan.model';
import { journey } from './journey.model';

const course = (name: string, yearOfStudy: number, cfu: number) => ({ name, yearOfStudy, cfu }) as StudyPlanCourse;
const exam = (courseName: string) => ({ courseName, grade: 28 }) as Examination;

describe('journey', () => {
  it('groups the plan by year, passed courses first, and counts their CFU', () => {
    const years = journey([course('physics', 2, 9), course('algebra', 1, 6), course('calculus', 1, 12)], [exam('Calculus')]);

    expect(years.map((y) => [y.year, y.earnedCfu, y.totalCfu])).toEqual([[1, 12, 18], [2, 0, 9]]);
    expect(years[0].steps.map((s) => [s.name, s.exam !== null])).toEqual([['calculus', true], ['algebra', false]]);
  });

  it('has no years without a plan', () => {
    expect(journey([], [exam('Calculus')])).toEqual([]);
  });
});
