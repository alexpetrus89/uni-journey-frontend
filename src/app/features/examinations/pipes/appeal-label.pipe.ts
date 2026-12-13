import { Pipe, PipeTransform } from '@angular/core';

import { appealLabel, ExaminationAppeal } from '../models/examination-appeal.model';

/** "Course", or "Course – module" when the appeal examines one module of an integrated course. */
@Pipe({ name: 'appealLabel' })
export class AppealLabelPipe implements PipeTransform {
  transform(appeal: Pick<ExaminationAppeal, 'course' | 'module'> | null | undefined): string {
    return appeal ? appealLabel(appeal) : '';
  }
}
