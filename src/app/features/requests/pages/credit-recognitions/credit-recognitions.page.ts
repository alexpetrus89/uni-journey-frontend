import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CREDIT_STATUS_TEXT } from '../../models/credit-recognition.model';
import { CreditRecognitionsService } from '../../services/credit-recognitions.service';

/** /user_professor/credit-recognitions: who enrolled in a master entrusted to the professor with exams of another, those to evaluate first. */
@Component({
  selector: 'app-credit-recognitions',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './credit-recognitions.page.html',
  // no date tile before the text: on a phone the button starts at the margin
  styles: '.list .row-end { padding-inline-start: 0; }',
})
export class CreditRecognitionsPage {
  private readonly service = inject(CreditRecognitionsService);

  protected readonly resource = rxResource({ stream: () => this.service.list() });
  protected readonly files = computed(() => valueOf(this.resource));
  protected readonly sections = computed(() => {
    const all = this.files() ?? [];
    const answered = all.filter((file) => file.status !== 'OPEN');
    return [
      { id: 'waiting-title', title: $localize`To evaluate`, files: all.filter((file) => file.status === 'OPEN') },
      ...(answered.length ? [{ id: 'answered-title', title: $localize`Already answered`, files: answered }] : []),
    ];
  });
  protected readonly status = CREDIT_STATUS_TEXT;
}
