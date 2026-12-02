import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { CountriesService } from '../../../../shared/countries/countries.service';
import { PasswordRulesComponent } from '../../../../shared/password-rules/password-rules.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { AdminUsersService } from '../../services/admin-users.service';

type StaffRole = 'PROFESSOR' | 'ADMIN';

@Component({
  selector: 'app-admin-user-new',
  imports: [ReactiveFormsModule, PageHeaderComponent, PasswordRulesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-user-new.page.html',
})
export class AdminUserNewPage implements OnInit {
  private readonly users = inject(AdminUsersService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly countriesService = inject(CountriesService);

  /** ?role=ADMIN|PROFESSOR from the account lists. */
  readonly roleParam = input<string | undefined>(undefined, { alias: 'role' });

  protected readonly countries = this.countriesService.getCountries();
  protected readonly form = inject(NonNullableFormBuilder).group({
    role: ['PROFESSOR' as StaffRole],
    username: ['', [Validators.required, Validators.email, Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],
    confirm: ['', Validators.required],
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    dob: ['', Validators.required],
    taxCode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{16}$/)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?\d{7,15}$/)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    country: [this.countriesService.getBrowserRegion() ?? '', Validators.required],
    zip: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly role = computed(() => this.value().role);
  protected readonly password = computed(() => this.value().password ?? '');
  protected readonly mismatch = computed(() => !!this.value().confirm && this.value().confirm !== this.value().password);

  protected readonly saving = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const role = this.roleParam();
    if (role === 'ADMIN' || role === 'PROFESSOR') this.form.controls.role.setValue(role);
  }

  protected invalid(name: keyof typeof this.form.controls): string | null {
    const server = this.serverErrors()[name];
    if (server) return server;
    const c = this.form.controls[name];
    return c.touched && c.invalid ? MESSAGES[name] ?? 'Required.' : null;
  }

  protected submit(rulesOk: boolean): void {
    this.serverErrors.set({});
    this.error.set(null);
    if (this.form.invalid || !rulesOk || this.mismatch()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.users.registerStaff({ ...value, taxCode: value.taxCode.toUpperCase() }).subscribe({
      next: (res) => {
        this.toast.success(`${res.username} created (${res.referenceCode}).`);
        void this.router.navigate(['/user_admin/users', value.role === 'ADMIN' ? 'admins' : 'professors']);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.serverErrors.set(err?.errors ?? {});
        this.error.set(err?.message ?? 'The account could not be created.');
      },
    });
  }
}

const MESSAGES: Partial<Record<string, string>> = {
  username: 'Enter a valid e-mail address.',
  password: 'Use 8 to 30 characters.',
  firstName: 'At least 2 characters.',
  lastName: 'At least 2 characters.',
  taxCode: '16 letters or digits.',
  phone: 'Use 7 to 15 digits, optionally starting with +.',
  zip: 'The postcode has 5 digits.',
};
