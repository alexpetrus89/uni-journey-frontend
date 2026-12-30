import { Dialog } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { degreeTitle } from '../../../../shared/pipes/degree.pipe';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { contentOf, CurriculumDesk, CurriculumDraft, DraftContent, DraftSlot, editorYears } from '../../models/curriculum-desk.model';
import { CurriculumDeskService } from '../../services/curriculum-desk.service';
import { ruleText } from './rule-text';
import { SlotDialogComponent, SlotDialogData } from './slot-dialog.component';

/** How long the page waits for another change before it saves. */
export const SAVE_DELAY_MS = 600;

/**
 * /user_professor/curricula/:id: the draft of a curriculum. Every change is saved on its own shortly after; the answer
 * says how the draft stands with each rule. The rules are the backend's: here nothing counts them again.
 */
@Component({
  selector: 'app-curriculum-editor',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:beforeunload)': 'warn($event)' },
  templateUrl: './curriculum-editor.page.html',
  styleUrl: './curriculum-editor.page.scss',
})
export class CurriculumEditorPage {
  private readonly service = inject(CurriculumDeskService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly dialog = inject(Dialog);

  /** Route parameter. */
  readonly id = input.required<string>();

  /**
   * The draft as the server has it, and what the page shows: they differ until the next save. Plain signals and not
   * derived from the resource, which loses its value when the page closes: the last save starts right then.
   */
  protected readonly draft = signal<CurriculumDraft | undefined>(undefined);
  protected readonly content = signal<DraftContent | undefined>(undefined);
  protected readonly loaded = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.service.draft(params).pipe(tap((draft) => {
      this.draft.set(draft);
      this.content.set(contentOf(draft));
    })),
  });

  private readonly degreeCourse = computed(() => valueOf(this.loaded)?.degreeCourse);
  protected readonly deskResource = rxResource({ params: () => this.degreeCourse(), stream: ({ params }) => this.service.desk(params) });
  private readonly desk = computed(() => valueOf(this.deskResource));
  private readonly moved = computed(() => new Map((valueOf(this.loaded)?.courses ?? [])
    .flatMap((course) => (course.yearOfStudy === null ? [] : [[course.id, course.yearOfStudy] as const]))));

  protected readonly years = computed(() => {
    const desk = this.desk();
    const content = this.content();
    return desk && content ? editorYears(desk, content, this.moved()) : undefined;
  });
  protected readonly failed = computed(() => this.loaded.error() !== undefined || this.deskResource.error() !== undefined);
  protected readonly serverDown = computed(() => serverFailed(this.loaded) || serverFailed(this.deskResource));
  protected readonly subtitle = computed(() => degreeTitle(this.degreeCourse()));

  protected readonly checks = computed(() => (this.draft()?.checks ?? []).map((check) => ({ ...check, ...ruleText(check) })));
  protected readonly toFix = computed(() => this.checks().filter((check) => check.blocking && !check.satisfied).length);

  protected readonly saving = signal<'saved' | 'waiting' | 'sending' | 'failed'>('saved');
  protected readonly error = signal<string | null>(null);
  /** Somebody else saved the draft: only reading it again helps. */
  protected readonly outdated = signal(false);
  protected readonly nameMissing = signal(false);
  protected readonly busy = signal(false);
  protected readonly canPublish = computed(() => this.saving() === 'saved' && !this.nameMissing() && hasLink(this.draft(), Rels.PUBLISH));
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // leaving the page saves what is still waiting, at once
    inject(DestroyRef).onDestroy(() => { if (this.saving() === 'waiting') this.save(); });
  }

  protected rename(name: string): void {
    const trimmed = name.trim();
    this.nameMissing.set(!trimmed);
    if (trimmed) this.change((content) => ({ ...content, name: trimmed }));
  }

  protected describe(description: string): void {
    this.change((content) => ({ ...content, description }));
  }

  protected toggle(course: string, chosen: boolean): void {
    this.change((content) => ({ ...content, courses: chosen ? [...content.courses, course] : content.courses.filter((id) => id !== course) }));
  }

  /** Adds a slot to a year, or changes the one at `index`. */
  protected editSlot(year: number, index?: number): void {
    const desk = this.desk();
    const content = this.content();
    if (!desk || !content) return;
    const ref = this.dialog.open<DraftSlot, SlotDialogData>(SlotDialogComponent, {
      data: { year, slot: index === undefined ? null : content.slots[index], courses: desk.courses, chosen: content.courses },
      backdropClass: 'ui-backdrop',
    });
    ref.closed.subscribe((slot) => {
      if (slot) this.change((now) => ({ ...now, slots: index === undefined ? [...now.slots, slot] : now.slots.map((old, i) => (i === index ? slot : old)) }));
    });
  }

  protected removeSlot(index: number): void {
    this.change((content) => ({ ...content, slots: content.slots.filter((_, i) => i !== index) }));
  }

  /** After a failure. */
  protected retry(): void {
    this.save();
  }

  /** Drops what was not saved and reads the draft again. */
  protected reload(): void {
    this.outdated.set(false);
    this.error.set(null);
    this.nameMissing.set(false);
    this.saving.set('saved');
    this.loaded.reload();
  }

  protected async publish(draft: CurriculumDraft): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Publish ${draft.name}?`,
      message: $localize`From now on students can choose it when they enroll. Those already enrolled keep the study plan they have.`,
      confirmLabel: $localize`Publish`,
    });
    if (!ok) return;
    this.busy.set(true);
    this.service.publish(draft).subscribe({
      next: (desk) => this.leave(desk, $localize`${draft.name} is published.`),
      error: (err: ApiError) => this.refused(err, $localize`The curriculum could not be published.`),
    });
  }

  protected async discard(draft: CurriculumDraft): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Delete the draft ${draft.name}?`,
      message: draft.revision
        ? $localize`The changes are lost. The published curriculum stays as it is.`
        : $localize`What you wrote is lost.`,
      confirmLabel: $localize`Delete the draft`,
      danger: true,
    });
    if (!ok) return;
    this.busy.set(true);
    clearTimeout(this.timer);
    this.service.discard(draft).subscribe({
      next: () => this.leave(this.desk(), $localize`The draft was deleted.`),
      error: (err: ApiError) => {
        this.refused(err, $localize`The draft could not be deleted.`);
        if (this.saving() === 'waiting') this.save();
      },
    });
  }

  protected warn(event: BeforeUnloadEvent): void {
    if (this.saving() !== 'saved') event.preventDefault();
  }

  private change(edit: (content: DraftContent) => DraftContent): void {
    this.content.update((content) => content && edit(content));
    // a request on its way finds the change when it comes back; an outdated draft can only be read again
    if (this.saving() === 'sending' || this.outdated()) return;
    this.saving.set('waiting');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), SAVE_DELAY_MS);
  }

  private save(): void {
    clearTimeout(this.timer);
    const draft = this.draft();
    const sent = this.content();
    if (!draft || !sent) return;
    this.saving.set('sending');
    this.service.save(draft, sent).subscribe({
      next: (saved) => {
        this.draft.set(saved);
        this.error.set(null);
        if (this.content() === sent) this.saving.set('saved');
        else this.save();
      },
      error: (err: ApiError) => {
        this.saving.set('failed');
        this.refused(err, $localize`Your last changes could not be saved.`);
      },
    });
  }

  private refused(err: ApiError, fallback: string): void {
    this.busy.set(false);
    const outdated = err.code === 'CONCURRENT_MODIFICATION';
    this.outdated.set(outdated);
    this.error.set(outdated
      ? $localize`Somebody else changed this draft in the meantime. Read it again to go on from their version: your last change is lost.`
      : localErrorMessage(err, fallback));
  }

  private leave(desk: CurriculumDesk | undefined, message: string): void {
    this.saving.set('saved');
    this.toast.success(message);
    void this.router.navigate(['/user_professor/curricula'], { queryParams: { degree: desk?.degreeCourse } });
  }
}
