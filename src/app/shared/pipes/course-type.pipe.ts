import { Pipe, PipeTransform } from '@angular/core';

const LABELS: Readonly<Record<string, string>> = {
  BASE: 'Core',
  CHARACTERIZING: 'Characterizing',
  RELATED: 'Related',
  ELECTIVE: 'Elective',
  OTHER: 'Other',
};

/** Turns a backend course type (e.g. ELECTIVE) into a readable label. Unknown values are humanized. */
@Pipe({ name: 'courseType' })
export class CourseTypePipe implements PipeTransform {
  transform(type: string | null | undefined): string {
    if (!type) return '';
    const key = type.toUpperCase();
    if (LABELS[key]) return LABELS[key];
    const words = type.toLowerCase().replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
}
