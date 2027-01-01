import { Pipe, PipeTransform } from '@angular/core';

/** The university stores degree courses in capitals: "INGEGNERIA CIVILE" -> "Ingegneria civile". */
export function degreeTitle(name: string | null | undefined): string {
  if (!name) return '';
  if (name !== name.toUpperCase()) return name;
  return name.charAt(0) + name.slice(1).toLowerCase();
}

/** BACHELOR -> "Bachelor degree". An unknown class is shown as it comes. */
export function degreeLevel(graduationClass: string | null | undefined): string {
  switch (graduationClass) {
    case 'BACHELOR':
      return $localize`Bachelor degree`;
    case 'MASTER':
      return $localize`Master degree`;
    case 'SINGLE_CYCLE':
      return $localize`Single-cycle master degree`;
    default:
      return graduationClass ?? '';
  }
}

@Pipe({ name: 'degreeTitle' })
export class DegreeTitlePipe implements PipeTransform {
  readonly transform = degreeTitle;
}

@Pipe({ name: 'degreeLevel' })
export class DegreeLevelPipe implements PipeTransform {
  readonly transform = degreeLevel;
}
