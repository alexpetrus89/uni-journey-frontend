import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { hasLink, Rels } from '../../../core/hal/hal.model';
import { ApiError } from '../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../core/models/error/error-messages';
import { ExternalDegreeFieldsComponent } from '../../../shared/external-degree/external-degree-fields.component';
import { askFor, DECLARATION_STATUS, DeclaredDegree, externalDegreeForm, externalDegreeOf } from '../../../shared/external-degree/external-degree.model';
import { valueOf } from '../../../shared/resource';
import { ToastService } from '../../../shared/services/toast.service';
import { ExternalDegreeService } from '../services/external-degree.service';

/** The bachelor's degree the student declared, what the administration answered, and the form to correct it. Nothing for the others. */
@Component({
  selector: 'app-external-degree-panel',
  imports: [DatePipe, ReactiveFormsModule, ExternalDegreeFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (degree(); as d) {
      <section class="panel stack" aria-labelledby="external-degree-title">
        <header class="spread">
          <h2 i18n id="external-degree-title" class="flush">Bachelor's degree of another university</h2>
          <span [class]="status[d.status].badge">{{ status[d.status].label }}</span>
        </header>
        <p><strong>{{ d.title }}</strong><br />
          <span class="muted">{{ d.university }} ({{ d.country }}) · {{ d.awardedOn | date: 'longDate' }}@if (d.grade) { · <ng-container i18n>grade {{ d.grade }}</ng-container> }</span></p>
        @switch (d.status) {
          @case ('DECLARED') {
            <p i18n class="alert alert--info">The administration is checking it. Meanwhile you follow the lectures, but you can't book exams: we write to you when it is done.</p>
          }
          @case ('REJECTED') {
            <div class="alert alert--warning"><span><ng-container i18n>The administration could not accept it, and you can't book exams until it does:</ng-container> {{ d.reasons }}</span></div>
          }
        }
        @if (editing()) {
          <form class="form-grid" (ngSubmit)="save()" [formGroup]="form" novalidate i18n-aria-label aria-label="Correct the degree">
            <ui-external-degree-fields [form]="form" [serverErrors]="serverErrors()" />
            @if (error(); as message) {
              <div class="alert alert--danger field--wide" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ message }}</div>
            }
            <div class="form-actions">
              <button i18n class="btn btn--primary" type="submit" [disabled]="busy()">Send it again</button>
              <button i18n class="btn btn--ghost" type="button" [disabled]="busy()" (click)="editing.set(false)">Cancel</button>
            </div>
          </form>
        } @else if (canEdit()) {
          <div class="cluster"><button i18n class="btn btn--sm" type="button" (click)="edit(d)">Correct it</button></div>
        }
      </section>
    }
  `,
})
export class ExternalDegreePanelComponent {
  private readonly service = inject(ExternalDegreeService);
  private readonly toast = inject(ToastService);

  protected readonly status = DECLARATION_STATUS;
  private readonly mine = rxResource({ stream: () => this.service.mine() });
  protected readonly degree = computed(() => valueOf(this.mine)?.declaration);
  protected readonly canEdit = computed(() => hasLink(valueOf(this.mine), Rels.EDIT));

  protected readonly form = externalDegreeForm(inject(NonNullableFormBuilder));
  protected readonly editing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});

  protected edit(degree: DeclaredDegree): void {
    const { university, title, country, awardedOn, grade } = degree;
    this.form.reset({ university, title, country, awardedOn, grade: grade ?? '' });
    askFor(this.form, true);
    this.error.set(null);
    this.serverErrors.set({});
    this.editing.set(true);
  }

  protected save(): void {
    const current = valueOf(this.mine);
    const degree = externalDegreeOf(this.form);
    if (!current || !degree) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.error.set(null);
    this.serverErrors.set({});
    this.busy.set(true);
    this.service.correct(current, degree).subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.mine.set(updated);
        this.editing.set(false);
        this.toast.success($localize`Sent: the administration checks it again.`);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.serverErrors.set(err?.errors ?? {});
        this.error.set(localErrorMessage(err, $localize`The degree could not be saved.`));
      },
    });
  }
}
