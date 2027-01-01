import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { ADMIN_PANELS, AdminPermission } from '../../../../core/session/admin-access.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { CountriesService } from '../../../../shared/countries/countries.service';
import { PersonalIdFieldsComponent } from '../../../../shared/identity/personal-id-fields.component';
import { personalIdForm, personalIdOf } from '../../../../shared/identity/personal-id';
import { checkPostcode, postcodeMessage } from '../../../../shared/postcode';
import { MunicipalityInputComponent } from '../../../../shared/municipalities/municipality-input.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { AdminUsersService } from '../../services/admin-users.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

type StaffRole = 'PROFESSOR' | 'ADMIN';

@Component({
  selector: 'app-admin-user-new',
  imports: [ReactiveFormsModule, PageHeaderComponent, MunicipalityInputComponent, PersonalIdFieldsComponent],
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
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    dob: ['', Validators.required],
    identity: personalIdForm(inject(NonNullableFormBuilder)),
    phone: ['', [Validators.required, Validators.pattern(/^\+?\d{7,15}$/)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    country: [this.countriesService.getBrowserRegion() ?? '', Validators.required],
    zip: [''],
  });

  private readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  protected readonly role = computed(() => this.value().role);

  private readonly adminAccess = inject(AdminAccessStore);
  /** Professors: ACCOUNT_CREATION; admins: the super admin only. */
  protected readonly canCreateProfessor = computed(() => this.adminAccess.can('ACCOUNT_CREATION'));
  protected readonly canCreateAdmin = this.adminAccess.isSuperAdmin;
  protected readonly panels = ADMIN_PANELS;
  /** Panels of the new admin: none until the super admin ticks them. */
  protected readonly permissions = signal<ReadonlySet<AdminPermission>>(new Set());

  protected readonly saving = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});
  protected readonly error = signal<string | null>(null);

  constructor() {
    checkPostcode(this.form.controls.zip, this.form.controls.country, inject(DestroyRef));
  }

  ngOnInit(): void {
    const allowed: StaffRole[] = [
      ...(this.canCreateProfessor() ? ['PROFESSOR' as const] : []),
      ...(this.canCreateAdmin() ? ['ADMIN' as const] : []),
    ];
    const asked = this.roleParam();
    const role = allowed.find((r) => r === asked) ?? allowed[0];
    if (role) this.form.controls.role.setValue(role);
  }

  protected togglePermission(permission: AdminPermission, granted: boolean): void {
    const next = new Set(this.permissions());
    if (granted) next.add(permission);
    else next.delete(permission);
    this.permissions.set(next);
  }

  protected invalid(name: Exclude<keyof typeof this.form.controls, 'identity'>): string | null {
    const server = this.serverErrors()[name];
    if (server) return server;
    const c = this.form.controls[name];
    if (c.touched && c.hasError('postcode')) return postcodeMessage(this.form.controls.country.value);
    return c.touched && c.invalid ? MESSAGES[name] ?? $localize`Required.` : null;
  }

  protected submit(): void {
    this.serverErrors.set({});
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { identity, ...value } = this.form.getRawValue();
    this.saving.set(true);
    const permissions = value.role === 'ADMIN' ? this.panels.map((p) => p.permission).filter((p) => this.permissions().has(p)) : undefined;
    this.users.registerStaff({ ...value, zip: value.zip.trim(), taxCode: personalIdOf(identity), permissions }).subscribe({
      next: (res) => {
        this.toast.success($localize`${res.username} created (${res.referenceCode}). We sent them the link to choose the password.`);
        void this.router.navigate(['/user_admin/users', value.role === 'ADMIN' ? 'admins' : 'professors']);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.serverErrors.set(err?.errors ?? {});
        this.error.set(localErrorMessage(err, $localize`The account could not be created.`));
      },
    });
  }
}

const MESSAGES: Partial<Record<string, string>> = {
  username: $localize`Enter a valid e-mail address.`,
  firstName: $localize`At least 2 characters.`,
  lastName: $localize`At least 2 characters.`,
  phone: $localize`Use 7 to 15 digits, optionally starting with +.`,
};
