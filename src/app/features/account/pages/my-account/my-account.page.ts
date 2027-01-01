import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { CountriesService } from '../../../../shared/countries/countries.service';
import { PersonalIdLabelPipe, PersonalIdNumberPipe } from '../../../../shared/identity/personal-id';
import { checkPostcode, postcodeMessage } from '../../../../shared/postcode';
import { MunicipalityInputComponent } from '../../../../shared/municipalities/municipality-input.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { ContactDetails, MyAccount, ROLE_CARDS } from '../../models/account.model';
import { PasswordPanelComponent } from '../../components/password-panel.component';
import { SecondFactorPanelComponent } from '../../components/second-factor-panel.component';
import { MyAccountService } from '../../services/my-account.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

type ContactField = keyof ContactDetails;

const MESSAGES: Readonly<Record<Exclude<ContactField, 'zipCode'>, string>> = {
  street: $localize`Enter the street and number (up to 100 characters).`,
  city: $localize`Enter the city (up to 50 characters).`,
  country: $localize`Choose a country.`,
  phone: $localize`Use 7 to 15 digits, optionally starting with +.`,
};

/**
 * /account/details: everything the account holds. Identity data and the codes assigned by the
 * system are shown read-only; the holder changes only address, city, country and phone.
 */
@Component({
  selector: 'app-my-account',
  imports: [ReactiveFormsModule, DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, DegreeTitlePipe, PasswordPanelComponent, SecondFactorPanelComponent, MunicipalityInputComponent, PersonalIdLabelPipe, PersonalIdNumberPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-account.page.html',
  styleUrl: './my-account.page.scss',
})
export class MyAccountPage {
  private readonly accounts = inject(MyAccountService);
  private readonly toast = inject(ToastService);
  private readonly allCountries = inject(CountriesService).getCountries();

  protected readonly account = rxResource({
    stream: () => this.accounts.get(),
  });

  protected readonly loaded = computed(() => valueOf(this.account));

  protected readonly form = inject(NonNullableFormBuilder).group({
    street: ['', [Validators.required, Validators.maxLength(100)]],
    zipCode: [''],
    city: ['', [Validators.required, Validators.maxLength(50)]],
    country: ['', Validators.required],
    // spaces are allowed while typing and removed before sending
    phone: ['', [Validators.required, Validators.pattern(/^\+?(\d ?){7,15}$/)]],
  });

  protected readonly saving = signal(false);
  protected readonly exporting = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverErrors = signal<Partial<Record<ContactField, string>>>({});

  /** The stored country may be a name from older data: keep it selectable. */
  protected readonly countries = computed(() => {
    const stored = valueOf(this.account)?.country;
    return stored && !this.allCountries.some((c) => c.code === stored)
      ? [{ code: stored, name: stored }, ...this.allCountries]
      : this.allCountries;
  });

  protected readonly countryName = computed(() => {
    const code = valueOf(this.account)?.country;
    return this.countries().find((c) => c.code === code)?.name ?? code ?? '';
  });

  constructor() {
    checkPostcode(this.form.controls.zipCode, this.form.controls.country, inject(DestroyRef));
    // fill the form when the account arrives, unless the user is already typing
    effect(() => {
      const account = valueOf(this.account);
      if (account && !this.form.dirty) untracked(() => this.reset(account));
    });
  }

  protected roleNames(account: MyAccount): string {
    return account.roles.map((role) => ROLE_CARDS[role].label).join(', ');
  }

  /** Downloads the personal data export as a JSON file. */
  protected downloadMyData(): void {
    this.exporting.set(true);
    this.accounts.exportData().subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `unijourney-my-data-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.exporting.set(false);
        this.toast.error($localize`Your data could not be downloaded. Try again in a moment.`);
      },
    });
  }

  protected reset(account: MyAccount | undefined = valueOf(this.account)): void {
    if (!account) return;
    this.form.reset({
      street: account.street,
      zipCode: account.zipCode,
      city: account.city,
      country: account.country,
      phone: account.phone ?? '',
    });
    this.serverErrors.set({});
    this.error.set(null);
  }

  protected fieldError(name: ContactField): string | null {
    const server = this.serverErrors()[name];
    if (server) return server;
    const c = this.form.controls[name];
    if (!c.touched || !c.invalid) return null;
    return name === 'zipCode' ? postcodeMessage(this.form.controls.country.value) : MESSAGES[name];
  }

  protected save(): void {
    this.error.set(null);
    this.serverErrors.set({});
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.accounts
      .updateContact({
        street: v.street.trim(),
        zipCode: v.zipCode.trim(),
        city: v.city.trim(),
        country: v.country,
        phone: v.phone.replace(/\s+/g, ''),
      })
      .subscribe({
        next: (account) => {
          this.saving.set(false);
          this.account.set(account);
          this.reset(account);
          this.toast.success($localize`Contact details saved.`);
        },
        error: (err: ApiError) => {
          this.saving.set(false);
          this.serverErrors.set((err?.errors ?? {}) as Partial<Record<ContactField, string>>);
          this.error.set(localErrorMessage(err, $localize`Your contact details could not be saved.`));
        },
      });
  }
}
