import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { startWith } from 'rxjs';

import { API } from '../../../../core/config/api-endpoints';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { RegistrationRequest } from '../../../../core/models/registration/registration-request.model';
import { oneTimeCode } from '../../../../core/routing/one-time-link';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { CountriesService } from '../../../../shared/countries/countries.service';
import { MunicipalityInputComponent } from '../../../../shared/municipalities/municipality-input.component';
import { CurriculumChoiceComponent } from '../../../catalog/components/curriculum-choice.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { RegistrationStepsComponent } from '../../components/registration-steps.component';
import { RegistrationService } from '../../services/registration.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

const DEFAULT_ORDERING = 'ORD270';

/** Messages for the client-side checks; the backend's field errors are shown as they come. */
const PATTERN_MESSAGES: Record<string, string> = {
  zip: $localize`The postcode has 5 digits.`,
  phone: $localize`Use 7 to 15 digits, optionally starting with +.`,
};

@Component({
  selector: 'app-registration',
  imports: [ReactiveFormsModule, RouterLink, RegistrationStepsComponent, DegreeLevelPipe, DegreeTitlePipe, MunicipalityInputComponent, CurriculumChoiceComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registration.page.html',
  styleUrl: '../../../auth-shared/auth-card.scss',
})
export class RegistrationPage implements OnInit {
  private readonly registration = inject(RegistrationService);
  private readonly countriesService = inject(CountriesService);

  /** From the invitation e-mail: /registration#invitation=… */
  readonly invitation = oneTimeCode('invitation');

  protected readonly providers = API.auth;
  protected readonly countries = this.countriesService.getCountries();
  private readonly catalogService = inject(CatalogService);
  private readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly catalogFailed = computed(() => serverFailed(this.catalog));
  protected readonly sortedDegreeCourses = computed(() => [...(valueOf(this.catalog) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));

  protected readonly form = inject(NonNullableFormBuilder).group({
    role: this.roleControl(),
    username: ['', [Validators.required, Validators.email, Validators.maxLength(50)]],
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
    curriculum: [''],
    invitationCode: [''],
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly role = computed(() => this.value().role);

  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverErrors = signal<Record<string, string>>({});
  /**
   * The e-mail the request was sent for. The answer is the same whatever is already registered:
   * the outcome (activation link, or a notice to an existing account) arrives by e-mail.
   */
  protected readonly requestedFor = signal<string | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const role = this.form.controls.role;
    role.valueChanges.pipe(startWith(role.value), takeUntilDestroyed(destroyRef)).subscribe((value) => {
      const student = value === 'STUDENT';
      const professor = value === 'PROFESSOR';
      setRequired(this.form.controls.degreeCourse, student);
      setRequired(this.form.controls.ordering, student);
      if (!student) setRequired(this.form.controls.curriculum, false);
      this.form.controls.invitationCode.setValidators(professor ? [Validators.required, Validators.maxLength(32)] : []);
      this.form.controls.invitationCode.updateValueAndValidity({ emitEvent: false });
    });
    // a server error belongs to the value that caused it
    this.form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => this.serverErrors.set({}));
  }

  ngOnInit(): void {
    const invitationCode = this.invitation();
    if (invitationCode) this.form.patchValue({ role: 'PROFESSOR', invitationCode });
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

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set($localize`Some fields need your attention.`);
      return;
    }
    this.error.set(null);
    this.submitting.set(true);
    const request = this.toRequest();
    this.registration.register(request).subscribe({
      next: () => {
        this.submitting.set(false);
        this.requestedFor.set(request.username);
      },
      error: (err: ApiError) => {
        this.submitting.set(false);
        if (err?.code === 'INVALID_INVITATION') {
          // next to the code, in the user's language: the backend's text is English
          this.serverErrors.set({
            invitationCode: $localize`This code is not valid for this e-mail, has expired or was already used. Check both, or ask for a new invitation.`,
          });
          this.error.set($localize`Some fields need your attention.`);
          return;
        }
        this.serverErrors.set(err?.errors ?? {});
        // a 503 is already on the global banner: no second message here
        this.error.set(localErrorMessage(err, $localize`Registration failed. Try again.`));
      },
    });
  }

  private toRequest(): RegistrationRequest {
    const v = this.form.getRawValue();
    const common = {
      username: v.username.trim(),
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
      ? { ...common, role: 'STUDENT', degreeCourse: v.degreeCourse.trim() || null, ordering: v.ordering.trim(), curriculum: v.curriculum || null }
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
