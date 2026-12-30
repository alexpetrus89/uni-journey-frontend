import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { DeskCourse, DraftSlot, groupCandidates } from '../../models/curriculum-desk.model';

export interface SlotDialogData {
  readonly year: number;
  /** The one to change, null for a new one. */
  readonly slot: DraftSlot | null;
  readonly courses: readonly DeskCourse[];
  /** Ids of the courses everybody takes. */
  readonly chosen: readonly string[];
}

/** A choice left to the student: when, how many CFU, and whether among a few courses or free. */
@Component({
  selector: 'app-slot-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'dialog', 'aria-labelledby': 'slot-title' },
  templateUrl: './slot-dialog.component.html',
  styleUrl: './slot-dialog.component.scss',
})
export class SlotDialogComponent {
  protected readonly ref = inject<DialogRef<DraftSlot>>(DialogRef);
  protected readonly data = inject<SlotDialogData>(DIALOG_DATA);

  protected readonly semester = signal(this.data.slot?.semester ?? 1);
  protected readonly cfu = signal(this.data.slot?.cfu ?? 6);
  protected readonly group = signal((this.data.slot?.options.length ?? 0) > 0);
  private readonly picked = signal<ReadonlySet<string>>(new Set(this.data.slot?.options));

  protected readonly candidates = computed(() =>
    groupCandidates(this.data.courses, { yearOfStudy: this.data.year, semester: this.semester(), cfu: this.cfu() }, this.data.chosen)
      .map((course) => ({ ...course, picked: this.picked().has(course.id) })));
  /** A course picked before and no longer suitable is left out. */
  private readonly options = computed(() => this.candidates().filter((course) => course.picked).map((course) => course.id));
  protected readonly validCfu = computed(() => Number.isInteger(this.cfu()) && this.cfu() >= 1 && this.cfu() <= 60);
  protected readonly ready = computed(() => this.validCfu() && (!this.group() || this.options().length > 1));

  protected pick(id: string, picked: boolean): void {
    this.picked.update((all) => {
      const next = new Set(all);
      if (picked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  protected confirm(): void {
    if (!this.ready()) return;
    this.ref.close({ yearOfStudy: this.data.year, semester: this.semester(), cfu: this.cfu(), options: this.group() ? this.options() : [] });
  }
}
