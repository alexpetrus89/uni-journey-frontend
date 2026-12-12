import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { hasLink } from '../../../../core/hal/hal.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { PasswordRulesComponent } from '../../../../shared/password-rules/password-rules.component';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import {
  AccountRels,
  AccountView,
  addProfileRel,
  degreeCourseName,
  PROFILE_ROLES,
  ProfileRole,
  profileRoles,
  removeProfileRel,
} from '../../models/account.model';
import { AccountsService } from '../../services/accounts.service';
import { StudentCareersComponent } from './student-careers.component';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  LAST_PROFILE: $localize`This is the only profile of the account: delete the account from its list instead.`,
  SELF_ACTION_FORBIDDEN: $localize`You can't change the profiles of your own account.`,
  PROFILE_EXISTS: $localize`The account already has this profile.`,
};

const SECURITY_MESSAGES: Partial<Record<ApiError['code'], string>> = {
  SELF_ACTION_FORBIDDEN: $localize`Change your own password from the sign-in page with "Forgot password".`,
  PASSWORD_REUSED: $localize`This password was used recently on this account. Choose a different one.`,
};

/**
 * /user_admin/accounts/:id: one account with all its profiles. Add/remove buttons appear only
 * when the backend offers the matching HAL link.
 */
@Component({
  selector: 'app-account-detail',
  imports: [ReactiveFormsModule, DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, PasswordRulesComponent, StudentCareersComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-detail.page.html',
  styles: `
    .profile { display: flex; flex-direction: column; gap: var(--space-1); }
    .profile i { width: 1.25rem; color: var(--color-primary); }
    .security__state { display: flex; align-items: center; gap: var(--space-2); }
  `,
})
export class AccountDetailPage {
  private readonly accounts = inject(AccountsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  /** Route parameter: the account (user) id. */
  readonly id = input.required<string>();

  protected readonly account = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.accounts.get(params),
  });
  protected readonly roles = computed(() => {
    const account = this.account.value();
    return account ? profileRoles(account) : [];
  });
  private readonly adminAccess = inject(AdminAccessStore);
  protected readonly profileRoles = PROFILE_ROLES;
  protected readonly degreeCourse = degreeCourseName;

  private readonly degreeCourses = toSignal(inject(CatalogService).getCatalog(), { initialValue: [] });
  protected readonly sortedDegreeCourses = computed(() => [...this.degreeCourses()].sort((a, b) => a.name.localeCompare(b.name)));

  /** The "add student profile" form is open. */
  protected readonly addingStudent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly studentForm = inject(NonNullableFormBuilder).group({
    degreeCourseName: ['', Validators.required],
    ordering: ['ORD270', Validators.required],
  });

  // --- sign-in security ---------------------------------------------------------------------

  protected readonly settingPassword = signal(false);
  protected readonly securityBusy = signal(false);
  protected readonly securityError = signal<string | null>(null);
  protected readonly passwordForm = inject(NonNullableFormBuilder).group({
    password: ['', Validators.required],
    confirm: ['', Validators.required],
  });
  private readonly passwordValue = toSignal(this.passwordForm.valueChanges, { initialValue: this.passwordForm.getRawValue() });
  protected readonly newPassword = computed(() => this.passwordValue().password ?? '');
  protected readonly mismatch = computed(() => !!this.passwordValue().confirm && this.passwordValue().confirm !== this.passwordValue().password);
  private readonly passwordRules = viewChild(PasswordRulesComponent);

  protected canUnlock(account: AccountView): boolean {
    return hasLink(account, AccountRels.UNLOCK);
  }

  protected canSetPassword(account: AccountView): boolean {
    return hasLink(account, AccountRels.SET_PASSWORD);
  }

  protected async unlock(account: AccountView): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Unlock this account?`,
      message: $localize`${account.firstName} ${account.lastName} will be able to sign in again with the current password. The failed attempts are cleared.`,
      confirmLabel: $localize`Unlock account`,
    });
    if (!ok) return;
    this.runSecurity(this.accounts.unlock(account), $localize`Account unlocked.`);
  }

  protected openPasswordForm(): void {
    this.securityError.set(null);
    this.passwordForm.reset();
    this.settingPassword.set(true);
  }

  protected submitPassword(account: AccountView): void {
    const rulesOk = this.passwordRules()?.valid() ?? true;
    if (this.passwordForm.invalid || !rulesOk || this.mismatch()) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.runSecurity(this.accounts.setPassword(account, this.passwordForm.getRawValue().password), $localize`New password set. The account holder has been notified by e-mail.`, () => {
      this.settingPassword.set(false);
      this.passwordForm.reset();
    });
  }

  private runSecurity(call: ReturnType<AccountsService['get']>, success: string, after?: () => void): void {
    this.securityError.set(null);
    this.securityBusy.set(true);
    call.subscribe({
      next: (updated) => {
        this.securityBusy.set(false);
        this.account.set(updated);
        this.toast.success(success);
        after?.();
      },
      error: (err: ApiError) => {
        this.securityBusy.set(false);
        this.securityError.set(localErrorMessage(err, $localize`The change could not be saved.`, SECURITY_MESSAGES));
      },
    });
  }

  /** The ADMIN profile is the super admin's to grant or remove (the backend refuses the others). */
  protected canAdd(account: AccountView, role: ProfileRole): boolean {
    return hasLink(account, addProfileRel(role)) && (role !== 'ADMIN' || this.adminAccess.isSuperAdmin());
  }

  protected canRemove(account: AccountView, role: ProfileRole): boolean {
    return hasLink(account, removeProfileRel(role)) && (role !== 'ADMIN' || this.adminAccess.isSuperAdmin());
  }

  protected has(role: ProfileRole): boolean {
    return this.roles().includes(role);
  }

  protected add(account: AccountView, role: ProfileRole): void {
    if (role === 'STUDENT') {
      this.error.set(null);
      this.addingStudent.set(true);
      return;
    }
    this.run(this.accounts.addProfile(account, role), $localize`${label(role)} profile added.`);
  }

  protected submitStudent(account: AccountView): void {
    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }
    const v = this.studentForm.getRawValue();
    this.run(
      this.accounts.addProfile(account, 'STUDENT', { degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase() }),
      $localize`Student profile added.`,
      () => {
        this.addingStudent.set(false);
        this.studentForm.reset();
      },
    );
  }

  protected async remove(account: AccountView, role: ProfileRole): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Remove the ${label(role).toLowerCase()} profile?`,
      message: $localize`${account.firstName} ${account.lastName} will no longer be able to act as ${label(role).toLowerCase()}. The account and its other profiles stay.`,
      confirmLabel: $localize`Remove profile`,
      danger: true,
    });
    if (!ok) return;
    this.run(this.accounts.removeProfile(account, role), $localize`${label(role)} profile removed.`);
  }

  private run(call: ReturnType<AccountsService['get']>, success: string, after?: () => void): void {
    this.error.set(null);
    this.busy.set(true);
    call.subscribe({
      next: (updated) => {
        this.busy.set(false);
        this.account.set(updated);
        this.toast.success(success);
        after?.();
      },
      error: (err: ApiError) => {
        this.busy.set(false);
        // CONFLICT_OF_INTEREST and the others not mapped: the backend detail as it comes
        this.error.set(localErrorMessage(err, $localize`The profile could not be changed.`, MESSAGES));
      },
    });
  }
}

function label(role: ProfileRole): string {
  return PROFILE_ROLES.find((r) => r.role === role)?.label ?? role;
}
