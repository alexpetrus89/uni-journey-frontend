import { ChangeDetectionStrategy, Component, inject, input, LOCALE_ID, output, signal } from '@angular/core';

import { hasLink, Rels } from '../../../core/hal/hal.model';
import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { Attachment, fileSize } from '../models/degree-change.model';
import { DegreeChangesService } from '../services/degree-changes.service';

/** The files of a request: each can be saved, and taken off while the backend offers `delete`. */
@Component({
  selector: 'app-attachment-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="list">
      @for (file of attachments(); track file.id) {
        <li>
          <i class="fa-solid" [class.fa-file-pdf]="file.mediaType === 'application/pdf'" [class.fa-file-image]="file.mediaType !== 'application/pdf'" aria-hidden="true"></i>
          <span class="what"><strong [id]="'file-' + file.id">{{ file.fileName }}</strong> <span class="muted small">{{ size(file) }}</span></span>
          <span class="row-end cluster">
            <button i18n class="btn btn--sm btn--ghost" type="button" [attr.aria-describedby]="'file-' + file.id" (click)="download(file)">Download</button>
            @if (removable(file)) {
              <button i18n class="btn btn--sm btn--ghost" type="button" [disabled]="busy()" [attr.aria-describedby]="'file-' + file.id" (click)="remove.emit(file)">Remove</button>
            }
          </span>
        </li>
      }
    </ul>
    @if (error(); as e) {
      <div class="alert alert--danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ e }}</div>
    }
  `,
  styles: `
    strong { overflow-wrap: anywhere; }
    li > i { color: var(--color-line-strong); }
  `,
})
export class AttachmentListComponent {
  private readonly service = inject(DegreeChangesService);
  private readonly locale = inject(LOCALE_ID);

  readonly attachments = input.required<readonly Attachment[]>();
  /** False where the files are only shown. */
  readonly removing = input(true);
  readonly busy = input(false);
  readonly remove = output<Attachment>();

  protected readonly error = signal<string | null>(null);

  protected size(file: Attachment): string {
    return fileSize(file.size, this.locale);
  }

  protected removable(file: Attachment): boolean {
    return this.removing() && hasLink(file, Rels.DELETE);
  }

  protected download(file: Attachment): void {
    this.error.set(null);
    this.service.download(file).subscribe({
      error: (err: ApiError) => this.error.set(localErrorMessage(err, $localize`The file could not be downloaded.`)),
    });
  }
}
