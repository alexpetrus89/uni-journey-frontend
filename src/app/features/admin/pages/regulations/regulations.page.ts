import { ChangeDetectionStrategy, Component, computed, inject, LOCALE_ID, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';

import { embedded, hasLink, HalCollection, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { valueOf } from '../../../../shared/resource';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { Regulation, RegulationForm, RegulationState } from '../../models/regulation.model';
import { RegulationService } from '../../services/regulation.service';

type NumberField = Exclude<keyof RegulationForm, 'firstYear' | 'firstSemesterEnd' | 'secondSemesterEnd' | 'internshipRequired'>;

interface NumberRule {
  readonly field: NumberField;
  readonly label: string;
  readonly min: number;
  readonly max: number;
}

/** The limits are those of the backend, which checks them again: the ones on exams and free choices come from the law. */
const RULES: readonly NumberRule[] = [
  { field: 'bachelorMaxExams', label: $localize`Most exams in a bachelor's degree`, min: 1, max: 20 },
  { field: 'masterMaxExams', label: $localize`Most exams in a master's degree`, min: 1, max: 12 },
  { field: 'singleCycleMaxExams', label: $localize`Most exams in a single-cycle master's degree`, min: 1, max: 30 },
  { field: 'bachelorFreeChoiceCfu', label: $localize`Least free-choice CFU in a bachelor's degree`, min: 12, max: 60 },
  { field: 'masterFreeChoiceCfu', label: $localize`Least free-choice CFU in a master's degree`, min: 8, max: 60 },
  { field: 'singleCycleFreeChoiceCfu', label: $localize`Least free-choice CFU in a single-cycle master's degree`, min: 8, max: 60 },
  { field: 'yearCfuTolerance', label: $localize`How far from 60 the CFU of a year may be`, min: 0, max: 30 },
  { field: 'moduleValidityYears', label: $localize`Academic years in which a passed module counts`, min: 1, max: 5 },
  { field: 'secondYearEntryCfu', label: $localize`Recognised CFU for the second year, when changing degree course`, min: 1, max: 60 },
  { field: 'thirdYearEntryCfu', label: $localize`Recognised CFU for the third year, when changing degree course`, min: 2, max: 120 },
];

/**
 * /user_admin/regulations: the rules of the university, each set valid from an academic year on. Only one still to begin
 * can be changed: who enrolled under another one keeps it.
 */
@Component({
  selector: 'app-regulations',
  imports: [ReactiveFormsModule, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './regulations.page.html',
  styleUrl: './regulations.page.scss',
})
export class RegulationsPage {
  private readonly service = inject(RegulationService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly rules = RULES;
  protected readonly regulations = rxResource({ stream: () => this.service.all() });
  protected readonly items = computed(() => embedded(valueOf(this.regulations), 'regulations'));
  protected readonly canAdd = computed(() => hasLink(valueOf(this.regulations), Rels.ADD_REGULATION));
  /** Proposed for a new one; the backend refuses a year that has begun. */
  private readonly nextYear = computed(() => Math.max(...this.items().map((item) => item.firstYear), new Date().getFullYear() - 1) + 1);

  /** The regulation in the form, 'new' for one more, null when the form is closed. */
  protected readonly editing = signal<Regulation | 'new' | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly stateLabel: Readonly<Record<RegulationState, string>> = {
    IN_FORCE: $localize`In force`, TO_COME: $localize`To come`, PAST: $localize`Past`,
  };
  protected readonly months = Array.from({ length: 12 }, (_, month) => ({
    value: month + 1, name: new Intl.DateTimeFormat(this.locale, { month: 'long' }).format(new Date(2024, month, 1)),
  }));

  protected readonly form = inject(NonNullableFormBuilder).group({
    firstYear: [0, [Validators.required, Validators.min(1900), Validators.max(2200)]],
    firstDay: [1, [Validators.required, Validators.min(1), Validators.max(31)]],
    firstMonth: [1],
    secondDay: [1, [Validators.required, Validators.min(1), Validators.max(31)]],
    secondMonth: [6],
    bachelorMaxExams: [0, limits('bachelorMaxExams')],
    masterMaxExams: [0, limits('masterMaxExams')],
    bachelorFreeChoiceCfu: [0, limits('bachelorFreeChoiceCfu')],
    masterFreeChoiceCfu: [0, limits('masterFreeChoiceCfu')],
    singleCycleMaxExams: [0, limits('singleCycleMaxExams')],
    singleCycleFreeChoiceCfu: [0, limits('singleCycleFreeChoiceCfu')],
    yearCfuTolerance: [0, limits('yearCfuTolerance')],
    moduleValidityYears: [0, limits('moduleValidityYears')],
    secondYearEntryCfu: [0, limits('secondYearEntryCfu')],
    thirdYearEntryCfu: [0, limits('thirdYearEntryCfu')],
    internshipRequired: [true],
  });

  /** "8 January" for 01-08, in the language of the page. */
  protected day(monthDay: string): string {
    const [month, day] = monthDay.split('-').map(Number);
    return new Intl.DateTimeFormat(this.locale, { day: 'numeric', month: 'long' }).format(new Date(2024, month - 1, day));
  }

  protected invalid(control: AbstractControl): boolean {
    return control.touched && control.invalid;
  }

  /** A new one starts from the latest: usually one or two rules change. */
  protected open(regulation: Regulation | 'new'): void {
    const from = regulation === 'new' ? this.items().at(0) : regulation;
    if (!from) return;
    const [firstMonth, firstDay] = from.firstSemesterEnd.split('-').map(Number);
    const [secondMonth, secondDay] = from.secondSemesterEnd.split('-').map(Number);
    this.error.set(null);
    this.form.reset({ ...numbersOf(from), internshipRequired: from.internshipRequired, firstDay, firstMonth, secondDay, secondMonth,
      firstYear: regulation === 'new' ? this.nextYear() : from.firstYear });
    if (regulation === 'new') this.form.controls.firstYear.enable();
    else this.form.controls.firstYear.disable();
    this.editing.set(regulation);
  }

  protected close(): void {
    this.editing.set(null);
  }

  protected save(): void {
    const editing = this.editing();
    const all = valueOf(this.regulations);
    if (!editing || !all) return;
    this.error.set(null);
    this.form.markAllAsTouched();
    const values = this.form.getRawValue();
    if (this.form.invalid || !exists(values.firstMonth, values.firstDay) || !exists(values.secondMonth, values.secondDay)) {
      this.error.set($localize`Some values are missing, or outside their limits.`);
      return;
    }
    if (values.thirdYearEntryCfu <= values.secondYearEntryCfu) {
      this.error.set($localize`The third year must ask for more CFU than the second.`);
      return;
    }
    const form: RegulationForm = { ...numbersOf(values), firstYear: values.firstYear, internshipRequired: values.internshipRequired,
      firstSemesterEnd: monthDay(values.firstMonth, values.firstDay), secondSemesterEnd: monthDay(values.secondMonth, values.secondDay) };
    this.run(editing === 'new' ? this.service.add(all, form) : this.service.change(editing, form), $localize`Regulation saved.`);
  }

  protected async remove(regulation: Regulation): Promise<void> {
    const sure = await this.confirm.confirm({
      title: $localize`Delete the regulation from ${regulation.academicYear}?`,
      message: $localize`The one before it goes on being valid.`,
      confirmLabel: $localize`Delete the regulation`,
      danger: true,
    });
    if (sure) this.run(this.service.delete(regulation), $localize`Regulation deleted.`);
  }

  private run(call: Observable<HalCollection<Regulation>>, success: string): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (all) => {
        this.busy.set(false);
        this.regulations.set(all);
        this.close();
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        const message = localErrorMessage(err, $localize`The regulations could not be changed.`, {
          STATE_CONFLICT: $localize`That academic year has already begun, or has a regulation already.`,
          DOMAIN_VALIDATION: $localize`Some values are missing, or outside their limits.`,
        });
        if (this.editing()) this.error.set(message);
        else this.toast.error(message);
      },
    });
  }
}

function limits(field: NumberField) {
  const { min, max } = RULES.find((rule) => rule.field === field)!;
  return [Validators.required, Validators.min(min), Validators.max(max), Validators.pattern(/^\d+$/)];
}

function numbersOf(from: Readonly<Record<NumberField, number>>): Record<NumberField, number> {
  return Object.fromEntries(RULES.map(({ field }) => [field, from[field]])) as Record<NumberField, number>;
}

/** 29 February counts: it is the 28th in the other years. */
function exists(month: number, day: number): boolean {
  return Number.isInteger(day) && new Date(2024, month - 1, day).getMonth() === month - 1;
}

function monthDay(month: number, day: number): string {
  return [month, day].map((part) => String(part).padStart(2, '0')).join('-');
}
