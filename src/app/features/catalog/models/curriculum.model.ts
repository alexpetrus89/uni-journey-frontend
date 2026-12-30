/** A study plan already filled in, except for its elective slots: the student copies one at the enrollment. */
export interface Curriculum {
  readonly name: string;
  readonly description: string | null;
  readonly cfu: number;
  readonly courses: readonly CurriculumCourse[];
  readonly slots: readonly CurriculumSlot[];
}

export interface CurriculumCourse {
  readonly name: string;
  readonly cfu: number;
  readonly yearOfStudy: number;
  readonly semester: number;
}

/** A place for a course the student chooses later: one of `options`, or any elective course when there are none. */
export interface CurriculumSlot {
  readonly yearOfStudy: number;
  readonly semester: number;
  readonly cfu: number;
  readonly options: readonly string[];
}

export interface CurriculumYear {
  readonly year: number;
  readonly cfu: number;
  readonly courses: readonly CurriculumCourse[];
  readonly slots: readonly CurriculumSlot[];
  /** The other curricula of the degree course have the same year: nothing to compare here. */
  readonly shared: boolean;
}

/** A curriculum year by year, each compared with the same year of the others. */
export function curriculumYears(curriculum: Curriculum, all: readonly Curriculum[]): CurriculumYear[] {
  const others = all.filter((other) => other.name !== curriculum.name);
  return [...new Set([...curriculum.courses, ...curriculum.slots].map((item) => item.yearOfStudy))]
    .sort((a, b) => a - b)
    .map((year) => {
      const { courses, slots } = ofYear(curriculum, year);
      return {
        year,
        courses,
        slots,
        cfu: [...courses, ...slots].reduce((sum, item) => sum + item.cfu, 0),
        shared: others.length > 0 && others.every((other) => content(other, year) === content(curriculum, year)),
      };
    });
}

function ofYear(curriculum: Curriculum, year: number) {
  return {
    courses: curriculum.courses.filter((course) => course.yearOfStudy === year),
    slots: curriculum.slots.filter((slot) => slot.yearOfStudy === year),
  };
}

function content(curriculum: Curriculum, year: number): string {
  const { courses, slots } = ofYear(curriculum, year);
  return JSON.stringify([
    courses.map((course) => course.name).sort(),
    slots.map((slot) => `${slot.semester}/${slot.cfu}/${[...slot.options].sort().join('|')}`).sort(),
  ]);
}
