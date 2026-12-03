import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { hasLink } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CatalogService } from '../../../catalog/services/catalog.service';
import {
  AccountView,
  addProfileRel,
  degreeCourseName,
  PROFILE_ROLES,
  ProfileRole,
  profileRoles,
  removeProfileRel,
} from '../../models/account.model';
import { AccountsService } from '../../services/accounts.service';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  LAST_PROFILE: 'This is the only profile of the account: delete the account from its list instead.',
  SELF_ACTION_FORBIDDEN: "You can't change the profiles of your own account.",
  PROFILE_EXISTS: 'The account already has this profile.',
};

/**
 * /user_admin/accounts/:id: one account with all its profiles. Add/remove buttons appear only
 * when the backend offers the matching HAL link.
 */
@Component({
  selector: 'app-account-detail',
  imports: [ReactiveFormsModule, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-detail.page.html',
  styles: `
    .profile { display: flex; flex-direction: column; gap: var(--space-1); }
    .profile i { width: 1.25rem; color: var(--color-primary); }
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

  protected canAdd(account: AccountView, role: ProfileRole): boolean {
    return hasLink(account, addProfileRel(role));
  }

  protected canRemove(account: AccountView, role: ProfileRole): boolean {
    return hasLink(account, removeProfileRel(role));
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
    this.run(this.accounts.addProfile(account, role), `${label(role)} profile added.`);
  }

  protected submitStudent(account: AccountView): void {
    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }
    const v = this.studentForm.getRawValue();
    this.run(
      this.accounts.addProfile(account, 'STUDENT', { degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase() }),
      'Student profile added.',
      () => {
        this.addingStudent.set(false);
        this.studentForm.reset();
      },
    );
  }

  protected async remove(account: AccountView, role: ProfileRole): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Remove the ${label(role).toLowerCase()} profile?`,
      message: `${account.firstName} ${account.lastName} will no longer be able to act as ${label(role).toLowerCase()}. The account and its other profiles stay.`,
      confirmLabel: 'Remove profile',
      danger: true,
    });
    if (!ok) return;
    this.run(this.accounts.removeProfile(account, role), `${label(role)} profile removed.`);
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
        this.error.set(MESSAGES[err?.code] ?? err?.message ?? 'The profile could not be changed.');
      },
    });
  }
}

function label(role: ProfileRole): string {
  return PROFILE_ROLES.find((r) => r.role === role)?.label ?? role;
}
