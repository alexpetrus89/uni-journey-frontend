import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { InstitutionStore } from '../../core/institution/institution.store';

/** What the university tells everybody, above every page. A notice is plain text and can be closed. */
@Component({
  selector: 'app-notices',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (institution.notices().length > 0) {
      <section i18n-aria-label aria-label="Notices from the university">
        @for (notice of institution.notices(); track notice.id) {
          <div class="alert" [class.alert--warning]="notice.level === 'WARNING'" [class.alert--info]="notice.level !== 'WARNING'">
            <i class="fa-solid" [class.fa-triangle-exclamation]="notice.level === 'WARNING'" [class.fa-circle-info]="notice.level !== 'WARNING'"
               aria-hidden="true"></i>
            <p>{{ notice.text }}</p>
            <button i18n-aria-label class="btn btn--ghost btn--sm btn--icon" type="button" aria-label="Close the notice"
                    (click)="institution.dismiss(notice.id)">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        }
      </section>
    }
  `,
  styles: `
    section { display: grid; gap: var(--space-2); padding: var(--space-4) var(--space-5) 0; }
    .alert { align-items: center; }
    p { flex: 1; margin: 0; overflow-wrap: anywhere; }
  `,
})
export class NoticesComponent {
  protected readonly institution = inject(InstitutionStore);
}
