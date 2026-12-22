import { Pipe, PipeTransform } from '@angular/core';

/** The subject areas of the backend's CourseType. */
const LABELS: Readonly<Record<string, string>> = {
  MATEMATICA: $localize`Mathematics`,
  FISICA: $localize`Physics`,
  CHIMICA: $localize`Chemistry`,
  INFORMATICA: $localize`Computer science`,
  ECONOMIA: $localize`Economics`,
  DISEGNO: $localize`Technical drawing`,
  IDRAULICA: $localize`Hydraulics`,
  BIOLOGIA: $localize`Biology`,
  ING_MECCANICA: $localize`Mechanical engineering`,
  ING_GESTIONALE: $localize`Management engineering`,
  ING_ELETTRICA: $localize`Electrical engineering`,
  ING_CIVILE: $localize`Civil engineering`,
  ING_INFORMATICA: $localize`Computer engineering`,
  ING_ELETTRONICA: $localize`Electronic engineering`,
  ING_AMBIENTALE: $localize`Environmental engineering`,
  ING_ENERGETICA: $localize`Energy engineering`,
  ING_DEI_SISTEMI: $localize`Systems engineering`,
  ING_DEI_MATERIALI: $localize`Materials engineering`,
  ING_DEI_PROCESSI: $localize`Process engineering`,
  LINGUA_STRANIERA: $localize`Foreign language`,
  ALTRO: $localize`Other subjects`,
};

/** Turns a backend course type (e.g. ING_CIVILE) into a readable label. Unknown values are humanized. */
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
