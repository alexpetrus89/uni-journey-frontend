import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ProfessorDutiesStore } from '../../../../core/session/professor-duties.store';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CurriculumDesk, CurriculumDraft, PublishedCurriculum } from '../../models/curriculum-desk.model';
import { CurriculumDeskService } from '../../services/curriculum-desk.service';

/**
 * /user_professor/curricula: the curricula of a degree course and the drafts being written, for the professor the
 * administrators entrusted with them. The degree course is in the address (`?degree=`), the first of theirs otherwise.
 */
@Component({
  selector: 'app-curricula',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeLevelPipe, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './curricula.page.html',
  styleUrl: './curricula.page.scss',
})
export class CurriculaPage {
  private readonly service = inject(CurriculumDeskService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  protected readonly held = inject(ProfessorDutiesStore);

  /** Query parameter: the degree course on screen. */
  readonly degree = input<string>();

  protected readonly degreeCourses = computed(() => this.held.duties().filter((held) => held.duty === 'CURRICULA'));
  protected readonly selected = computed(() => {
    const all = this.degreeCourses();
    return (all.find((held) => held.degreeCourse === this.degree()) ?? all[0])?.degreeCourse;
  });

  protected readonly resource = rxResource({ params: () => this.selected(), stream: ({ params }) => this.service.desk(params) });
  protected readonly desk = computed(() => valueOf(this.resource));

  protected readonly name = linkedSignal<string | undefined, string>({ source: this.selected, computation: () => '' });
  protected readonly copyOf = linkedSignal<string | undefined, string>({ source: this.selected, computation: () => '' });
  protected readonly busy = signal(false);
  protected readonly error = linkedSignal<string | undefined, string | null>({ source: this.selected, computation: () => null });

  protected show(degree: string): void {
    void this.router.navigate([], { queryParams: { degree }, queryParamsHandling: 'merge' });
  }

  protected canRetire(curriculum: PublishedCurriculum): boolean {
    return hasLink(curriculum, Rels.RETIRE);
  }

  protected canOffer(curriculum: PublishedCurriculum): boolean {
    return hasLink(curriculum, Rels.OFFER);
  }

  protected create(desk: CurriculumDesk): void {
    const name = this.name().trim();
    if (!name) {
      this.error.set($localize`Give the curriculum a name.`);
      return;
    }
    this.error.set(null);
    this.open(this.service.create(desk, { name, copyOf: this.copyOf() || null }), (message) => this.error.set(message));
  }

  protected revise(curriculum: PublishedCurriculum): void {
    this.open(this.service.revise(curriculum), (message) => this.tell(message));
  }

  protected async retire(curriculum: PublishedCurriculum): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Stop offering ${curriculum.name}?`,
      message: $localize`New students can no longer choose it. Those already enrolled keep their study plan. You can offer it again at any time.`,
      confirmLabel: $localize`Stop offering`,
      danger: true,
    });
    if (ok) this.change(this.service.retire(curriculum), $localize`${curriculum.name} is no longer offered.`);
  }

  protected offerAgain(curriculum: PublishedCurriculum): void {
    this.change(this.service.offerAgain(curriculum), $localize`${curriculum.name} is offered again.`);
  }

  private open(call: Observable<CurriculumDraft>, failed: (message: string | null) => void): void {
    this.busy.set(true);
    call.subscribe({
      next: (draft) => void this.router.navigate(['/user_professor/curricula', draft.id]),
      error: (err: ApiError) => {
        this.busy.set(false);
        failed(localErrorMessage(err, $localize`The draft could not be opened.`));
      },
    });
  }

  private change(call: Observable<CurriculumDesk>, success: string): void {
    this.busy.set(true);
    call.subscribe({
      next: (desk) => {
        this.busy.set(false);
        this.resource.set(desk);
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.tell(localErrorMessage(err, $localize`The curriculum could not be changed.`));
      },
    });
  }

  private tell(message: string | null): void {
    if (message) this.toast.error(message);
  }
}
