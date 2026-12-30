import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { concatMap, from, Observable, switchMap, tap } from 'rxjs';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage, messageForCode } from '../../../../core/models/error/error-messages';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CurriculumChoiceComponent } from '../../../catalog/components/curriculum-choice.component';
import { AttachmentListComponent } from '../../components/attachment-list.component';
import { ACCEPTED_FILES, Attachment, DegreeChange, fileProblem, MAX_ATTACHMENTS } from '../../models/degree-change.model';
import { DegreeChangesService } from '../../services/degree-changes.service';

const LIST = '/user_student/requests';
const TEXT_MAX_LENGTH = 2000;

/**
 * /user_student/requests/degree-change, and /:id for a draft: the form of a request to change degree course.
 * The request exists on the server from the first save: adding a file or submitting saves the form first, so the
 * student fills in one page without thinking of drafts.
 */
@Component({
  selector: 'app-degree-change-form',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, CurriculumChoiceComponent, AttachmentListComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './degree-change-form.page.html',
  styleUrl: './degree-change-form.page.scss',
})
export class DegreeChangeFormPage {
  private readonly service = inject(DegreeChangesService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  /** Route parameter (withComponentInputBinding): the draft to go on with; none for a new request. */
  readonly id = input<string>();

  protected readonly list = LIST;
  protected readonly accept = ACCEPTED_FILES;
  protected readonly maxLength = TEXT_MAX_LENGTH;

  protected readonly requests = rxResource({ stream: () => this.service.mine() });
  protected readonly destinations = rxResource({ stream: () => this.service.destinations() });
  private readonly loaded = computed(() => valueOf(this.requests));
  protected readonly choices = computed(() => valueOf(this.destinations) ?? []);

  /** The request as the server has it; null until the first save. */
  protected readonly draft = signal<DegreeChange | null>(null);
  protected readonly ready = signal(false);
  protected readonly allowed = computed(() => (this.id() ? hasLink(this.draft(), Rels.EDIT) : hasLink(this.loaded(), Rels.REQUEST_CHANGE)));
  protected readonly attachments = computed(() => this.draft()?.attachments ?? []);
  protected readonly full = computed(() => this.attachments().length >= MAX_ATTACHMENTS);

  protected readonly form = inject(NonNullableFormBuilder).group({
    destinationId: ['', Validators.required],
    curriculum: [''],
    motivation: ['', Validators.maxLength(TEXT_MAX_LENGTH)],
    notes: ['', Validators.maxLength(TEXT_MAX_LENGTH)],
  });
  private readonly destinationId = toSignal(this.form.controls.destinationId.valueChanges, { initialValue: '' });
  /** Name of the chosen degree course, which its curricula are looked up with. */
  protected readonly destination = computed(() => this.choices().find((choice) => choice.id === this.destinationId())?.name ?? '');

  /** The degree course of the draft no longer accepts requests. */
  protected readonly destinationGone = signal(false);
  protected readonly busy = signal(false);
  /** The student tried to submit without the reasons, which a draft may lack. */
  protected readonly reasonsMissing = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fileError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const requests = this.loaded();
      if (!requests || !this.destinations.hasValue()) return;
      untracked(() => { if (!this.ready()) this.open(requests.items.find((request) => request.id === this.id()) ?? null); });
    });
  }

  private open(draft: DegreeChange | null): void {
    this.draft.set(draft);
    // a destination may have lost its professor since the last time: it is chosen again
    const offered = this.choices().some((choice) => choice.id === draft?.destinationId);
    this.destinationGone.set(draft !== null && !offered);
    if (draft && offered) {
      this.form.patchValue({ destinationId: draft.destinationId, curriculum: draft.curriculum ?? '' });
    }
    this.form.patchValue({ motivation: draft?.motivation ?? '', notes: draft?.notes ?? '' });
    this.ready.set(true);
  }

  protected saveDraft(): void {
    if (!this.valid()) return;
    this.run(this.save(), () => {
      this.toast.success($localize`Draft saved.`);
      void this.router.navigateByUrl(LIST);
    });
  }

  protected async submit(): Promise<void> {
    const reasons = this.form.controls.motivation.value.trim();
    this.reasonsMissing.set(!reasons);
    if (!this.valid() || !reasons) return;
    const sure = await this.confirm.confirm({
      title: $localize`Submit the request?`,
      message: $localize`After that you can no longer change it: you can only withdraw it. Nothing changes in your career until it is accepted and you confirm.`,
      confirmLabel: $localize`Submit the request`,
    });
    if (!sure) return;
    this.run(this.save().pipe(switchMap((draft) => this.service.submit(draft))), () => {
      this.toast.success($localize`The request has been submitted.`);
      void this.router.navigateByUrl(LIST);
    });
  }

  protected attach(event: Event): void {
    const field = event.target as HTMLInputElement;
    const files = [...(field.files ?? [])];
    field.value = '';   // the same file can be chosen again
    this.fileError.set(null);
    if (!files.length) return;
    if (!this.valid()) {
      this.fileError.set($localize`First choose where you want to go, then add the files.`);
      return;
    }
    const problem = files.map(fileProblem).find((text) => text !== null)
      ?? (this.attachments().length + files.length > MAX_ATTACHMENTS ? $localize`A request can have at most five files.` : null);
    if (problem) {
      this.fileError.set(problem);
      return;
    }
    // one at a time, and each answer shows its file: those before one that fails stay attached
    this.run(this.save().pipe(
      switchMap((draft) => from(files).pipe(concatMap((file) => this.service.attach(draft, file)))),
      tap((draft) => this.draft.set(draft)),
    ), undefined, this.fileError);
  }

  protected detach(file: Attachment): void {
    this.fileError.set(null);
    this.run(this.service.detach(file).pipe(tap((draft) => this.draft.set(draft))), undefined, this.fileError);
  }

  private valid(): boolean {
    this.form.markAllAsTouched();
    return this.form.valid;
  }

  /** Creates the draft the first time, then keeps it up to date with the form. */
  private save(): Observable<DegreeChange> {
    const v = this.form.getRawValue();
    const form = { destinationId: v.destinationId, curriculum: v.curriculum || null, motivation: v.motivation.trim() || null, notes: v.notes.trim() || null };
    const draft = this.draft();
    if (draft) return this.service.edit(draft, form).pipe(tap((saved) => this.draft.set(saved)));
    return this.service.draft(this.loaded()!, form).pipe(tap((created) => {
      this.draft.set(created);
      // reloading the page finds the draft again
      this.location.replaceState(`${LIST}/degree-change/${created.id}`);
    }));
  }

  private run(action: Observable<unknown>, done?: () => void, error = this.error): void {
    error.set(null);
    this.busy.set(true);
    action.subscribe({
      error: (err: ApiError) => {
        this.busy.set(false);
        error.set(localErrorMessage(err, $localize`The operation could not be completed.`, { ATTACHMENT_REJECTED: messageForCode('ATTACHMENT_REJECTED') }));
      },
      complete: () => {
        this.busy.set(false);
        done?.();
      },
    });
  }
}
