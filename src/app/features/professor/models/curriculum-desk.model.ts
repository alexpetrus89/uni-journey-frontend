import { HalResource } from '../../../core/hal/hal.model';

export type CourseActivity = 'TAUGHT' | 'INTERNSHIP' | 'FINAL_EXAM';

/** A course of the degree course; `semester` is the one in which its lectures end. */
export interface DeskCourse {
  readonly id: string;
  readonly name: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly semester: number;
  readonly activity: CourseActivity;
}

/** Links `revise`, and `retire` or `offer`. */
export interface PublishedCurriculum extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly cfu: number;
  readonly offered: boolean;
  readonly hasDraft: boolean;
}

export interface DraftSummary extends HalResource {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
  /** It changes a published curriculum. */
  readonly revision: boolean;
}

/** GET /teaching/curricula?degreeCourse= (link `create-draft`). */
export interface CurriculumDesk extends HalResource {
  readonly degreeCourse: string;
  readonly graduationClass: string;
  readonly duration: number;
  readonly courses: readonly DeskCourse[];
  readonly curricula: readonly PublishedCurriculum[];
  readonly drafts: readonly DraftSummary[];
}

/** A place for a course the student chooses: one of `options` (ids), or any elective course when there are none. */
export interface DraftSlot {
  readonly yearOfStudy: number;
  readonly semester: number;
  readonly cfu: number;
  readonly options: readonly string[];
}

export type Rule =
  | 'TOTAL_CFU' | 'YEAR_CFU' | 'INTERNSHIP' | 'FINAL_EXAM' | 'FREE_CHOICE_CFU' | 'PREREQUISITES'
  | 'GROUP_COURSES' | 'GROUP_REPEATS' | 'GROUP_SIZE' | 'EXAMS';

/** How the draft stands with a rule, as the backend counts it. `courses`: the names of those that break it. */
export interface RuleCheck {
  readonly rule: Rule;
  readonly blocking: boolean;
  readonly satisfied: boolean;
  readonly year: number | null;
  readonly value: number | null;
  readonly min: number | null;
  readonly max: number | null;
  readonly courses: readonly string[];
}

/** What the professor writes. */
export interface DraftContent {
  readonly name: string;
  readonly description: string;
  /** Ids. */
  readonly courses: readonly string[];
  readonly slots: readonly DraftSlot[];
}

/** GET /teaching/curricula/{id}/draft (links `save`, `delete`, and `publish` when every blocking rule is respected). */
export interface CurriculumDraft extends HalResource {
  readonly id: string;
  readonly degreeCourse: string;
  readonly name: string;
  readonly description: string | null;
  /** It changes a published curriculum: the name is fixed. */
  readonly revision: boolean;
  readonly version: number;
  readonly updatedAt: string;
  /** `yearOfStudy` only when the curriculum teaches the course in another year than its own. */
  readonly courses: readonly { readonly id: string; readonly yearOfStudy: number | null }[];
  readonly slots: readonly DraftSlot[];
  readonly checks: readonly RuleCheck[];
}

export function contentOf(draft: CurriculumDraft): DraftContent {
  return { name: draft.name, description: draft.description ?? '', courses: draft.courses.map((course) => course.id), slots: draft.slots };
}

export interface EditorYear {
  readonly year: number;
  readonly cfu: number;
  readonly courses: readonly (DeskCourse & { readonly chosen: boolean })[];
  /** With their position in the draft: two slots can be equal. */
  readonly slots: readonly { readonly index: number; readonly slot: DraftSlot; readonly options: readonly string[] }[];
}

/**
 * The page of the editor: for each year the courses that can go in it, by semester, and the elective slots.
 *
 * @param moved the year of the courses that this curriculum teaches in another year than their own
 */
export function editorYears(desk: CurriculumDesk, content: DraftContent, moved: ReadonlyMap<string, number>): EditorYear[] {
  const chosen = new Set(content.courses);
  const names = new Map(desk.courses.map((course) => [course.id, course.name]));
  return Array.from({ length: desk.duration }, (_, i) => i + 1).map((year) => {
    const courses = desk.courses
      .filter((course) => (moved.get(course.id) ?? course.yearOfStudy) === year)
      .map((course) => ({ ...course, chosen: chosen.has(course.id) }))
      .sort((a, b) => a.semester - b.semester || a.name.localeCompare(b.name));
    const slots = content.slots
      .map((slot, index) => ({ index, slot, options: slot.options.map((id) => names.get(id) ?? id).sort((a, b) => a.localeCompare(b)) }))
      .filter(({ slot }) => slot.yearOfStudy === year);
    return {
      year, courses, slots,
      cfu: courses.reduce((sum, course) => sum + (course.chosen ? course.cfu : 0), 0) + slots.reduce((sum, { slot }) => sum + slot.cfu, 0),
    };
  });
}

/** The courses a group can offer: taught in its year, over by its semester, worth its CFU, and not already taken by everybody. */
export function groupCandidates(courses: readonly DeskCourse[], slot: Omit<DraftSlot, 'options'>, chosen: readonly string[]): DeskCourse[] {
  return courses.filter((course) => course.activity === 'TAUGHT' && course.cfu === slot.cfu && course.yearOfStudy === slot.yearOfStudy
    && course.semester <= slot.semester && !chosen.includes(course.id));
}
