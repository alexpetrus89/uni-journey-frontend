import { Examination } from '../../examinations/models/examination.model';
import { StudyPlanCourse } from '../../study_plan/models/study-plan.model';

/** A course of the plan as a step of the student's journey. */
export interface JourneyStep {
  readonly name: string;
  readonly cfu: number;
  /** The booklet entry, once the exam is passed and accepted. */
  readonly exam: Examination | null;
}

export interface JourneyYear {
  readonly year: number;
  readonly steps: readonly JourneyStep[];
  readonly earnedCfu: number;
  readonly totalCfu: number;
}

/** The study plan year by year, each course with its booklet entry; passed courses come first. */
export function journey(courses: readonly StudyPlanCourse[], booklet: readonly Examination[]): JourneyYear[] {
  const passed = new Map(booklet.map((exam) => [exam.courseName.toLowerCase(), exam]));
  const years = [...new Set(courses.map((c) => c.yearOfStudy))].sort((a, b) => a - b);
  return years.map((year) => {
    const steps = courses
      .filter((c) => c.yearOfStudy === year)
      .map((c) => ({ name: c.name, cfu: c.cfu, exam: passed.get(c.name.toLowerCase()) ?? null }))
      .sort((a, b) => Number(b.exam !== null) - Number(a.exam !== null) || a.name.localeCompare(b.name));
    const sum = (list: readonly JourneyStep[]) => list.reduce((total, s) => total + s.cfu, 0);
    return { year, steps, earnedCfu: sum(steps.filter((s) => s.exam)), totalCfu: sum(steps) };
  });
}

/** Whole days from today to an ISO date (yyyy-MM-dd), both taken as calendar days: negative once past. */
export function daysUntil(isoDate: string, today = new Date()): number {
  const [year, month, day] = isoDate.split('-').map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000);
}
