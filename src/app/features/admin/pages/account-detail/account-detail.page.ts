import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { hasLink } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { CurriculumChoiceComponent } from '../../../catalog/components/curriculum-choice.component';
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
import { ExternalDegreeFieldsComponent } from '../../../../shared/external-degree/external-degree-fields.component';
import { askFor, asksForDegree, externalDegreeForm, externalDegreeOf } from '../../../../shared/external-degree/external-degree.model';
import { PersonalIdLabelPipe, PersonalIdNumberPipe } from '../../../../shared/identity/personal-id';
import { serverFailed, valueOf } from '../../../../shared/resource';
import { DegreeLevelPipe, DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  LAST_PROFILE: $localize`This is the only profile of the account: delete the account from its list instead.`,
  SELF_ACTION_FORBIDDEN: $localize`You can't change the profiles of your own account.`,
  PROFILE_EXISTS: $localize`The account already has this profile.`,
};

const SECURITY_MESSAGES: Partial<Record<ApiError['code'], string>> = {
  SELF_ACTION_FORBIDDEN: $localize`Change your own password from the sign-in page with "Forgot password".`,
};

/**
 * /user_admin/accounts/:id: one account with all its profiles. Add/remove buttons appear only
 * when the backend offers the matching HAL link.
 */
@Component({
  selector: 'app-account-detail',
  imports: [ReactiveFormsModule, DatePipe, PageHeaderComponent, LoadingComponent, EmptyStateComponent, StudentCareersComponent, DegreeLevelPipe, DegreeTitlePipe, CurriculumChoiceComponent, ExternalDegreeFieldsComponent, PersonalIdLabelPipe, PersonalIdNumberPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-detail.page.html',
  styles: `
    .tile--on { background: var(--color-primary-soft); color: var(--color-primary); }
    .what .muted { font-size: var(--text-sm); }
    .hero__numbers .code { color: inherit; }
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

  private readonly catalogService = inject(CatalogService);
  private readonly catalog = rxResource({ stream: () => this.catalogService.getCatalog() });
  protected readonly catalogFailed = computed(() => serverFailed(this.catalog));
  protected readonly sortedDegreeCourses = computed(() => [...(valueOf(this.catalog) ?? [])].sort((a, b) => a.name.localeCompare(b.name)));

  /** The "add student profile" form is open. */
  protected readonly addingStudent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly studentForm = inject(NonNullableFormBuilder).group({
    degreeCourseName: ['', Validators.required],
    ordering: ['ORD270', Validators.required],
    curriculum: [''],
    externalDegree: externalDegreeForm(inject(NonNullableFormBuilder)),
  });
  /** A master was chosen: the account may hold a bachelor of this university, or one of another. */
  protected readonly asksForDegree = signal(false);

  constructor() {
    this.studentForm.controls.degreeCourseName.valueChanges.pipe(takeUntilDestroyed()).subscribe((name) => {
      const needed = asksForDegree(this.sortedDegreeCourses().find((course) => course.name === name)?.graduationClass);
      this.asksForDegree.set(needed);
      askFor(this.studentForm.controls.externalDegree, needed);
    });
  }

  // --- sign-in security ---------------------------------------------------------------------

  protected readonly securityBusy = signal(false);
  protected readonly securityError = signal<string | null>(null);

  protected canUnlock(account: AccountView): boolean {
    return hasLink(account, AccountRels.UNLOCK);
  }

  protected canResetPassword(account: AccountView): boolean {
    return hasLink(account, AccountRels.RESET_PASSWORD);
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

  /** The administrator neither chooses nor sees the password: the holder gets a link by e-mail. */
  protected async resetPassword(account: AccountView): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Send a reset link?`,
      message: $localize`The current password of ${account.firstName} ${account.lastName} stops working now and their sessions end. They get an e-mail with a link, valid for 24 hours, to choose a new one.`,
      confirmLabel: $localize`Send a reset link`,
    });
    if (!ok) return;
    this.runSecurity(this.accounts.resetPassword(account), $localize`Password reset. The holder gets the link by e-mail.`);
  }

  private runSecurity(call: ReturnType<AccountsService['get']>, success: string): void {
    this.securityError.set(null);
    this.securityBusy.set(true);
    call.subscribe({
      next: (updated) => {
        this.securityBusy.set(false);
        this.account.set(updated);
        this.toast.success(success);
      },
      error: (err: ApiError) => {
        this.securityBusy.set(false);
        this.securityError.set(localErrorMessage(err, $localize`The change could not be saved.`, SECURITY_MESSAGES));
      },
    });
  }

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
    this.run(this.accounts.addProfile(account, role), $localize`${label(role)} profile added.`);
  }

  protected submitStudent(account: AccountView): void {
    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }
    const v = this.studentForm.getRawValue();
    this.run(
      this.accounts.addProfile(account, 'STUDENT', { degreeCourseName: v.degreeCourseName, ordering: v.ordering.trim().toUpperCase(), curriculum: v.curriculum || null,
        externalDegree: externalDegreeOf(this.studentForm.controls.externalDegree) }),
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
