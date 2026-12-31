import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { InstitutionStore } from '../../../../core/institution/institution.store';
import { embedded, hasLink, HalCollection, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { Notice, NoticeForm, NoticeLevel, noticeTime, NoticeTime } from '../../models/institution-settings.model';
import { InstitutionSettingsService } from '../../services/institution-settings.service';

/** Today as yyyy-MM-dd, on this computer's calendar. */
function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
}

/** The notices on the pages of the university: all of them, over or to come too. */
@Component({
  selector: 'app-university-notices',
  imports: [ReactiveFormsModule, DatePipe, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './university-notices.component.html',
  styles: `
    li { flex-wrap: wrap; }
    .what { flex: 1 1 16rem; overflow-wrap: anywhere; }
    .actions { display: flex; gap: var(--space-1); }
    form { padding-top: var(--space-4); }
  `,
})
export class UniversityNoticesComponent {
  private readonly service = inject(InstitutionSettingsService);
  private readonly institution = inject(InstitutionStore);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly notices = rxResource({ stream: () => this.service.notices() });
  protected readonly items = computed(() => embedded(valueOf(this.notices), 'notices').map((notice) => ({ notice, time: noticeTime(notice, today()) })));
  protected readonly canAdd = computed(() => hasLink(valueOf(this.notices), Rels.ADD_NOTICE));

  /** The notice in the form, 'new' for one more, null when the form is closed. */
  protected readonly editing = signal<Notice | 'new' | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly timeLabel: Readonly<Record<NoticeTime, string>> = {
    NOW: $localize`Shown now`, TO_COME: $localize`To come`, OVER: $localize`Over`,
  };
  protected readonly form = inject(NonNullableFormBuilder).group({
    level: ['INFO' as NoticeLevel],
    italian: ['', [Validators.required, Validators.maxLength(300)]],
    english: ['', [Validators.required, Validators.maxLength(300)]],
    startsOn: ['', Validators.required],
    endsOn: ['', Validators.required],
  });

  protected open(notice: Notice | 'new'): void {
    this.error.set(null);
    const { level, italian, english, startsOn, endsOn } = notice === 'new'
      ? { level: 'INFO' as const, italian: '', english: '', startsOn: today(), endsOn: '' }
      : notice;
    this.form.reset({ level, italian, english, startsOn, endsOn });
    this.editing.set(notice);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected save(): void {
    const editing = this.editing();
    const all = valueOf(this.notices);
    if (!editing || !all) return;
    const form: NoticeForm = this.form.getRawValue();
    if (this.form.invalid || !form.italian.trim() || !form.english.trim()) {
      this.error.set($localize`Write the text in both languages and choose the two days.`);
      return;
    }
    if (form.endsOn < form.startsOn) {
      this.error.set($localize`The last day comes before the first one.`);
      return;
    }
    this.run(editing === 'new' ? this.service.addNotice(all, form) : this.service.changeNotice(editing, form), $localize`Notice saved.`);
  }

  protected async remove(notice: Notice): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Delete this notice?`,
      message: $localize`It disappears from the pages. To stop showing it and keep it here, change its last day instead.`,
      confirmLabel: $localize`Delete the notice`,
      danger: true,
    });
    if (sure) this.run(this.service.deleteNotice(notice), $localize`Notice deleted.`);
  }

  private run(call: Observable<HalCollection<Notice>>, success: string): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (all) => {
        this.busy.set(false);
        this.notices.set(all);
        this.close();
        void this.institution.load();
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        const message = localErrorMessage(err, $localize`The notices could not be changed.`,
          { STATE_CONFLICT: $localize`There are already 50 notices: delete those that are over.` });
        if (this.editing()) this.error.set(message);
        else this.toast.error(message);
      },
    });
  }
}
