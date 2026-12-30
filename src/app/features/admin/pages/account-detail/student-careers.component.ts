import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { CareerDocumentsComponent } from '../../../careers/components/career-documents.component';
import { careerProgress, finalGradeLabel, MAX_FINAL_GRADE, MIN_FINAL_GRADE } from '../../../careers/models/career.model';
import { Careers, CareersService } from '../../../careers/services/careers.service';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

/**
 * Admin, inside the account page: the student's careers and, when the backend offers `graduate`
 * (every course of the current plan in the booklet), the form that awards the degree. Each career
 * offers its PDF documents (booklet, transcript, certificates).
 */
@Component({
  selector: 'app-student-careers',
  imports: [DatePipe, ReactiveFormsModule, LoadingComponent, CareerDocumentsComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel stack" aria-labelledby="careers-title">
      <h2 i18n id="careers-title">Careers</h2>
      @if (careers.isLoading() && !careers.value()) {
        <ui-loading [rows]="2" />
      } @else if (careers.error()) {
        <p i18n class="muted">The careers couldn't be loaded.</p>
      } @else if (careers.value(); as list) {
        <ul class="list list--wrap">
          @for (career of list.items; track career.careerId) {
            <li>
              <span class="what">
                <strong>{{ (career.degreeCourse?.name | degreeTitle) || '—' }}</strong>
                <span class="muted small">
                  <ng-container i18n>Register</ng-container>&ngsp;<span class="code">{{ career.register }}</span>
                  · <ng-container i18n>enrolled on {{ career.enrolledOn | date: 'longDate' }}</ng-container>
                  @if (career.totalCfu) { · {{ career.earnedCfu }}/{{ career.totalCfu }} CFU ({{ progress(career) }}%) }
                </span>
              </span>
              <span class="row-end">
                @if (career.current) { <span i18n class="badge badge--primary">Current</span> }
                @if (career.status === 'GRADUATED') {
                  <span i18n class="badge badge--seal" i18n-title title="Graduated on {{ career.graduatedOn | date: 'longDate' }}">Graduated · {{ finalGrade(career) }}</span>
                } @else if (career.status === 'TRANSFERRED') {
                  <span i18n class="badge" i18n-title title="Closed on {{ career.transferredOn | date: 'longDate' }}">Changed degree course</span>
                } @else {
                  <span i18n class="badge badge--success">Enrolled</span>
                }
              </span>
              <app-career-documents class="documents" [career]="career" />
            </li>
          }
        </ul>

        @if (canGraduate()) {
          @if (!graduating()) {
            <p i18n class="muted">Every course of the current study plan is in the booklet: the degree can be awarded.</p>
            <div class="cluster">
              <button i18n class="btn btn--primary btn--sm" type="button" (click)="graduating.set(true)">
                <i class="fa-solid fa-award" aria-hidden="true"></i> Award the degree
              </button>
            </div>
          } @else {
            <form i18n-aria-label class="form-grid" [formGroup]="form" (ngSubmit)="graduate(list)" novalidate aria-label="Award the degree">
              <div class="field">
                <label i18n for="finalGrade">Final grade (out of 110)</label>
                <input id="finalGrade" type="number" formControlName="finalGrade" [min]="minGrade" [max]="maxGrade" required />
                @if (form.controls.finalGrade.touched && form.controls.finalGrade.invalid) {
                  <span i18n class="field__error">Between {{ minGrade }} and {{ maxGrade }}.</span>
                }
              </div>
              <label class="checkbox">
                <input type="checkbox" formControlName="honors" [attr.disabled]="!canHaveHonors() ? true : null" />
                <ng-container i18n>Cum laude (only with 110)</ng-container>
              </label>
              <p i18n class="muted">The degree is dated today and closes the career: no more bookings or study plan changes.</p>
              <div class="form-actions">
                <button class="btn btn--primary" type="submit" [disabled]="busy()">@if (busy()) {<ng-container i18n>Saving…</ng-container>} @else {<ng-container i18n>Award the degree</ng-container>}</button>
                <button i18n class="btn btn--ghost" type="button" (click)="graduating.set(false)">Cancel</button>
              </div>
            </form>
          }
        }
        @if (error(); as e) {
          <div class="alert alert--danger" role="alert"><i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i>{{ e }}</div>
        }
      }
    </section>
  `,
  styles: `
    .checkbox { display: flex; align-items: center; gap: var(--space-2); }
    li:has(.documents) { flex-wrap: wrap; }
    .documents { flex-basis: 100%; }
  `,
})
export class StudentCareersComponent {
  private readonly service = inject(CareersService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  /** The student's account id. */
  readonly accountId = input.required<string>();

  protected readonly careers = rxResource({
    params: () => this.accountId(),
    stream: ({ params }) => this.service.ofStudent(params),
  });
  protected readonly canGraduate = computed(() => hasLink(this.careers.value(), Rels.GRADUATE));

  protected readonly minGrade = MIN_FINAL_GRADE;
  protected readonly maxGrade = MAX_FINAL_GRADE;
  protected readonly progress = careerProgress;
  protected readonly finalGrade = finalGradeLabel;

  protected readonly graduating = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(NonNullableFormBuilder).group({
    finalGrade: [MAX_FINAL_GRADE, [Validators.required, Validators.min(MIN_FINAL_GRADE), Validators.max(MAX_FINAL_GRADE)]],
    honors: [false],
  });
  private readonly gradeValue = toSignal(this.form.controls.finalGrade.valueChanges, { initialValue: MAX_FINAL_GRADE });
  protected readonly canHaveHonors = computed(() => Number(this.gradeValue()) === MAX_FINAL_GRADE);

  protected async graduate(careers: Careers): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const finalGrade = Number(this.form.getRawValue().finalGrade);
    const honors = this.canHaveHonors() && this.form.getRawValue().honors;
    const ok = await this.confirm.confirm({
      title: $localize`Award the degree?`,
      message: $localize`Final grade ${finalGrade}/110${honors ? $localize` cum laude` : ''}. The career is closed and cannot be reopened.`,
      confirmLabel: $localize`Award the degree`,
    });
    if (!ok) return;
    this.error.set(null);
    this.busy.set(true);
    this.service.graduate(careers, { finalGrade, honors }).subscribe({
      next: () => {
        this.busy.set(false);
        this.graduating.set(false);
        this.toast.success($localize`Degree awarded.`);
        this.careers.reload();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The degree could not be awarded.`));
      },
    });
  }
}
