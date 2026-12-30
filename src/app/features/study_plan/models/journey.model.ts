import { Examination } from '../../examinations/models/examination.model';
import { PlanSlot, StudyPlan, StudyPlanCourse } from './study-plan.model';

/** A course of the plan as a step of the student's journey. */
export interface JourneyStep {
  readonly course: StudyPlanCourse;
  /** The booklet entry, once the exam is passed and accepted. */
  readonly exam: Examination | null;
  /** The elective slot the course fills, if the student chose it. */
  readonly slot: PlanSlot | null;
}

export interface JourneyYear {
  readonly year: number;
  readonly steps: readonly JourneyStep[];
  /** Elective slots still without a course. */
  readonly openSlots: readonly PlanSlot[];
  readonly earnedCfu: number;
  /** CFU of the courses and of the open slots. */
  readonly totalCfu: number;
}

/** What a journey needs of the plan; no slots without a curriculum. */
type PlanContent = Pick<StudyPlan, 'courses'> & Partial<Pick<StudyPlan, 'slots'>>;

/** The study plan year by year, each course with its booklet entry; passed courses come first. */
export function journey({ courses, slots = [] }: PlanContent, booklet: readonly Examination[]): JourneyYear[] {
  const passed = new Map(booklet.map((exam) => [exam.courseName.toLowerCase(), exam]));
  const open = slots.filter((slot) => slot.course === null);
  const filled = new Map(slots.map((slot) => [slot.course, slot]));
  const years = [...new Set([...courses, ...open].map((c) => c.yearOfStudy))].sort((a, b) => a - b);
  return years.map((year) => {
    const steps = courses
      .filter((c) => c.yearOfStudy === year)
      .map((c) => ({ course: c, exam: passed.get(c.name.toLowerCase()) ?? null, slot: filled.get(c.name) ?? null }))
      .sort((a, b) => Number(b.exam !== null) - Number(a.exam !== null) || a.course.name.localeCompare(b.course.name));
    const openSlots = open.filter((slot) => slot.yearOfStudy === year);
    return {
      year,
      steps,
      openSlots,
      earnedCfu: sumCfu(steps.filter((s) => s.exam).map((s) => s.course)),
      totalCfu: sumCfu(steps.map((s) => s.course)) + sumCfu(openSlots),
    };
  });
}

/** CFU of the whole plan: its courses and the slots still to fill. */
export function planCfu({ courses, slots = [] }: PlanContent): number {
  return sumCfu(courses) + sumCfu(slots.filter((slot) => slot.course === null));
}

function sumCfu(items: readonly { readonly cfu: number }[]): number {
  return items.reduce((total, item) => total + item.cfu, 0);
}
