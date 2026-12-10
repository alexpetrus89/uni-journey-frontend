import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { Career, CareerDocumentType, careerDocuments, documentLabel } from '../models/career.model';
import { CareerDocumentsService } from '../services/career-documents.service';

/**
 * The PDF documents of a career (booklet, transcript, certificates) as download buttons: one
 * per `document-*` link of the career, so the backend decides which ones exist. Used in the
 * student's careers page and in the administrator's view of a student.
 */
@Component({
  selector: 'app-career-documents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (documents().length) {
      <div class="cluster documents" role="group" i18n-aria-label aria-label="PDF documents">
        @for (type of documents(); track type) {
          <button class="btn btn--sm btn--ghost" type="button" [disabled]="busy() !== null" (click)="download(type)"
                  [attr.aria-busy]="busy() === type">
            <i class="fa-solid" [class.fa-file-pdf]="busy() !== type" [class.fa-spinner]="busy() === type" [class.fa-spin]="busy() === type" aria-hidden="true"></i>
            {{ label(type) }}
          </button>
        }
      </div>
      @if (error(); as e) {
        <div class="alert alert--danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ e }}</div>
      }
    }
  `,
  styles: `
    .documents { flex-wrap: wrap; }
  `,
})
export class CareerDocumentsComponent {
  private readonly service = inject(CareerDocumentsService);

  readonly career = input.required<Career>();

  protected readonly documents = computed(() => careerDocuments(this.career()));
  protected readonly busy = signal<CareerDocumentType | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly label = documentLabel;

  protected download(type: CareerDocumentType): void {
    this.error.set(null);
    this.busy.set(type);
    this.service.download(this.career(), type).subscribe({
      next: () => this.busy.set(null),
      error: (err: ApiError) => {
        this.busy.set(null);
        this.error.set(localErrorMessage(err, $localize`The document could not be generated. Try again in a moment.`));
      },
    });
  }
}
