import { RuleCheck } from '../../models/curriculum-desk.model';

export interface RuleText {
  readonly title: string;
  /** Where the draft stands: a count, or the courses to look at. */
  readonly detail: string | null;
}

/** A rule in words. The figures come from the backend, which is the only one that checks them. */
export function ruleText(check: RuleCheck): RuleText {
  const { value, min, max } = check;
  const courses = check.courses.length > 0 ? check.courses.join(', ') : null;
  switch (check.rule) {
    case 'TOTAL_CFU':
      return { title: $localize`${min} CFU in all`, detail: $localize`${value} so far` };
    case 'YEAR_CFU':
      return { title: $localize`From ${min} to ${max} CFU in year ${check.year}`, detail: $localize`${value} so far` };
    case 'INTERNSHIP':
      return { title: $localize`The internship`, detail: missingOrTooMany(check) };
    case 'FINAL_EXAM':
      return { title: $localize`The final exam`, detail: missingOrTooMany(check) };
    case 'FREE_CHOICE_CFU':
      return { title: $localize`At least ${min} CFU of the student's free choice`, detail: $localize`${value} so far` };
    case 'PREREQUISITES':
      return { title: $localize`Every course comes after its prerequisites`, detail: courses && $localize`Too early: ${courses}` };
    case 'GROUP_COURSES':
      return { title: $localize`The courses of a group fit its place`, detail: courses && $localize`Wrong CFU, year or semester: ${courses}` };
    case 'GROUP_REPEATS':
      return { title: $localize`No group offers a course everybody takes`, detail: courses && $localize`Already in the plan: ${courses}` };
    case 'GROUP_SIZE':
      return { title: $localize`The groups have enough different courses`, detail: check.satisfied ? null : $localize`Only ${value} of ${min} places can be filled` };
    case 'EXAMS':
      return { title: $localize`No more than ${max} exams`, detail: $localize`${value} now, with the free choices counted as one` };
  }
}

function missingOrTooMany(check: RuleCheck): string | null {
  if (check.satisfied) return null;
  return check.value ? $localize`There can be only one` : $localize`Missing`;
}
