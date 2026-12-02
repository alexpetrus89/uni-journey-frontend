import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { StaffRegistrationRequest } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';

@Component({
    selector: 'app-admin-user-new',
    templateUrl: './admin-user-new.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule, ReactiveFormsModule]
})
export class AdminUserNewPage implements OnInit {
  private readonly users = inject(AdminUsersService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly saving = signal(false);
  readonly serverErrors = signal<Record<string, string>>({});
  readonly generalError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    role: this.fb.nonNullable.control<'PROFESSOR' | 'ADMIN'>('PROFESSOR'),
    username: ['', [Validators.required, Validators.email, Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(30)]],
    confirm: ['', Validators.required],
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    dob: ['', Validators.required],
    taxCode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{16}$/)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9. ()-]{7,25}$/)]],
    street: ['', Validators.required],
    city: ['', Validators.required],
    country: ['', Validators.required],
    zip: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
  });

  ngOnInit(): void {
    const role = this.route.snapshot.queryParamMap.get('role');
    if (role === 'ADMIN' || role === 'PROFESSOR') this.form.controls.role.setValue(role);
  }

  invalid(name: keyof typeof this.form.controls): boolean {
    const c = this.form.controls[name];
    return c.touched && c.invalid;
  }

  submit(): void {
    this.serverErrors.set({});
    this.generalError.set(null);
    const value = this.form.getRawValue();
    if (this.form.invalid || value.password !== value.confirm) {
      this.form.markAllAsTouched();
      if (value.password !== value.confirm) this.serverErrors.set({ confirm: 'Passwords do not match' });
      return;
    }
    const request: StaffRegistrationRequest = { ...value, taxCode: value.taxCode.toUpperCase() };
    this.saving.set(true);
    this.users.registerStaff(request).subscribe({
      next: res => {
        this.saving.set(false);
        this.toast.success(`${res.username} registered (${res.referenceCode}).`);
        this.router.navigate(['/user_admin/users', request.role === 'ADMIN' ? 'admins' : 'professors']);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.serverErrors.set(err?.errors ?? {});
        this.generalError.set(err?.message ?? 'Registration failed.');
      },
    });
  }
}
