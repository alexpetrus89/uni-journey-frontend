import { Examination } from '../../examinations/models/examination.model';
import { PlanSlot, StudyPlanCourse } from './study-plan.model';
import { journey, planCfu } from './journey.model';

const course = (name: string, yearOfStudy: number, cfu: number) => ({ name, yearOfStudy, cfu }) as StudyPlanCourse;
const slot = (id: string, yearOfStudy: number, chosen: string | null) => ({ id, yearOfStudy, semester: 1, cfu: 6, options: [], course: chosen }) as PlanSlot;
const exam = (courseName: string) => ({ courseName, grade: 28 }) as Examination;

describe('journey', () => {
  it('groups the plan by year, passed courses first, and counts their CFU', () => {
    const years = journey({ courses: [course('physics', 2, 9), course('algebra', 1, 6), course('calculus', 1, 12)] }, [exam('Calculus')]);

    expect(years.map((y) => [y.year, y.earnedCfu, y.totalCfu])).toEqual([[1, 12, 18], [2, 0, 9]]);
    expect(years[0].steps.map((s) => [s.course.name, s.exam !== null])).toEqual([['calculus', true], ['algebra', false]]);
  });

  it('has no years without a plan', () => {
    expect(journey({ courses: [] }, [exam('Calculus')])).toEqual([]);
  });

  it('keeps the elective slots without a course in their year and counts their CFU', () => {
    const plan = { courses: [course('calculus', 1, 12), course('lean production', 2, 6)], slots: [slot('a', 2, 'lean production'), slot('b', 2, null), slot('c', 3, null)] };
    const years = journey(plan, []);

    expect(years.map((y) => [y.year, y.totalCfu, y.openSlots.map((s) => s.id)])).toEqual([[1, 12, []], [2, 12, ['b']], [3, 6, ['c']]]);
    expect(years[1].steps[0].slot?.id).toBe('a');
    expect(years[0].steps[0].slot).toBeNull();
    expect(planCfu(plan)).toBe(30);
  });
});
