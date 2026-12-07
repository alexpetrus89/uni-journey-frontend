import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { startWith } from 'rxjs';

import { API } from '../../../../core/config/api-endpoints';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { RegistrationRequest } from '../../../../core/models/registration/registration-request.model';
import { RegistrationResponse } from '../../../../core/models/registration/registration-response.model';
import { CountriesService } from '../../../../shared/countries/countries.service';
import { PasswordRulesComponent } from '../../../../shared/password-rules/password-rules.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { RegistrationService } from '../../services/registration.service';

const DEFAULT_ORDERING = 'ORD270';

/** Messages for the client-side checks; the backend's field errors are shown as they come. */
const PATTERN_MESSAGES: Record<string, string> = {
  zip: $localize`The postcode has 5 digits.`,
  phone: $localize`Use 7 to 15 digits, optionally starting with +.`,
};

@Component({
  selector: 'app-registration',
  imports: [ReactiveFormsModule, RouterLink, PasswordRulesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registration.page.html',
  styleUrl: '../../../auth-shared/auth-card.scss',
})
export class RegistrationPage {
  private readonly registration = inject(RegistrationService);
  private readonly router = inject(Router);
  private readonly countriesService = inject(CountriesService);

  protected readonly providers = API.auth;
  protected readonly countries = this.countriesService.getCountries();
  protected readonly degreeCourses = toSignal(inject(CatalogService).getCatalog(), { initialValue: [] });
  protected readonly sortedDegreeCourses = computed(() => [...this.degreeCourses()].sort((a, b) => a.name.localeCompare(b.name)));

  protected readonly form = inject(NonNullableFormBuilder).group({
    role: this.roleControl(),
    username: ['', [Validators.required, Validators.email, Validators.maxLength(50)]],
    password: ['', Validators.required],
    confirm: ['', Validators.required],
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    dob: ['', Validators.required],
    taxCode: ['', [Validators.required, Validators.minLength(16), Validators.maxLength(16)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    country: [this.countriesService.getBrowserRegion() ?? '', Validators.required],
    zip: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
    // same rule as PhoneNumber.REGEX in the backend
    phone: ['', [Validators.required, Validators.pattern(/^\+?\d{7,15}$/)]],
    degreeCourse: [''],
    ordering: [DEFAULT_ORDERING],
    invitationCode: [''],
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly role = computed(() => this.value().role);
  protected readonly password = computed(() => this.value().password ?? '');
  protected readonly mismatch = computed(() => !!this.value().confirm && this.value().confirm !== this.value().password);

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  /** 409 ACCOUNT_EXISTS: the e-mail or tax code belongs to an account that can add this profile itself. */
  protected readonly accountExists = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly created = signal<RegistrationResponse | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const role = this.form.controls.role;
    role.valueChanges.pipe(startWith(role.value), takeUntilDestroyed(destroyRef)).subscribe((value) => {
      const student = value === 'STUDENT';
      const professor = value === 'PROFESSOR';
      setRequired(this.form.controls.degreeCourse, student);
      setRequired(this.form.controls.ordering, student);
      this.form.controls.invitationCode.setValidators(professor ? [Validators.required, Validators.maxLength(32)] : []);
      this.form.controls.invitationCode.updateValueAndValidity({ emitEvent: false });
    });
    // a server error belongs to the value that caused it
    this.form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => this.serverErrors.set({}));
  }

  protected fieldError(name: keyof typeof this.form.controls): string | null {
    const server = this.serverErrors()[name];
    if (server) return server;
    const control = this.form.controls[name];
    if (!control.invalid || !control.touched) return null;
    if (control.hasError('required')) return $localize`Required.`;
    if (control.hasError('email')) return $localize`Enter a valid e-mail address.`;
    if (control.hasError('minlength') || control.hasError('maxlength')) {
      return name === 'taxCode' ? $localize`The tax code has 16 characters.` : $localize`Too long.`;
    }
    if (control.hasError('pattern')) return PATTERN_MESSAGES[name] ?? $localize`Invalid value.`;
    return $localize`Invalid value.`;
  }

  protected submit(rulesOk: boolean): void {
    this.accountExists.set(false);
    if (this.form.invalid || !rulesOk || this.mismatch()) {
      this.form.markAllAsTouched();
      this.error.set($localize`Some fields need your attention.`);
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    this.registration.register(this.toRequest()).subscribe({
      next: (created) => {
        this.submitting.set(false);
        this.created.set(created);
      },
      error: (err: ApiError) => {
        this.submitting.set(false);
        this.serverErrors.set(err?.errors ?? {});
        this.accountExists.set(err?.code === 'ACCOUNT_EXISTS');
        this.error.set(
          err?.status === 503 ? $localize`Registration is temporarily unavailable. Try again later.` : (err?.message ?? $localize`Registration failed. Try again.`),
        );
      },
    });
  }

  protected goToSignIn(): void {
    void this.router.navigateByUrl('/login');
  }

  private toRequest(): RegistrationRequest {
    const v = this.form.getRawValue();
    const common = {
      username: v.username.trim(),
      password: v.password,
      confirm: v.confirm,
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      dob: v.dob,
      taxCode: v.taxCode.trim().toUpperCase(),
      street: v.street.trim(),
      city: v.city.trim(),
      country: v.country,
      zip: v.zip.trim(),
      phone: v.phone.trim(),
    };
    return v.role === 'STUDENT'
      ? { ...common, role: 'STUDENT', degreeCourse: v.degreeCourse.trim() || null, ordering: v.ordering.trim() }
      : { ...common, role: 'PROFESSOR', invitationCode: v.invitationCode.trim().toUpperCase() };
  }

  private roleControl() {
    return inject(NonNullableFormBuilder).control<'STUDENT' | 'PROFESSOR'>('STUDENT');
  }
}

function setRequired(control: AbstractControl, required: boolean): void {
  control.setValidators(required ? [Validators.required] : []);
  control.updateValueAndValidity({ emitEvent: false });
}
