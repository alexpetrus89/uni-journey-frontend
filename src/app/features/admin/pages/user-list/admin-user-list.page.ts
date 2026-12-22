import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { accountIdOf } from '../../models/account.model';
import { ManagedAdmin, ManagedUser, USER_KINDS, userCode, UserKind } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

const PAGE_SIZE = 20;
const PROFILE_LABEL: Record<UserKind, string> = { students: 'student', professors: 'professor', admins: 'administrator' };

@Component({
  selector: 'app-admin-user-list',
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-user-list.page.html',
})
export class AdminUserListPage {
  private readonly users = inject(AdminUsersService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  /** Route parameter: students | professors | admins. */
  readonly kindParam = input<string>('students', { alias: 'kind' });

  protected readonly kinds = USER_KINDS;
  private readonly adminAccess = inject(AdminAccessStore);
  /** The tabs: only the lists this admin may open. */
  protected readonly visibleKinds = computed(() =>
    USER_KINDS.filter((k) => (k.kind === 'admins' ? this.adminAccess.isSuperAdmin() : this.adminAccess.can(k.kind === 'students' ? 'STUDENTS' : 'PROFESSORS'))));
  /** "New": professors need ACCOUNT_CREATION, administrators are the super admin's. */
  protected readonly canCreate = computed(() =>
    this.kind() === 'admins' ? this.adminAccess.isSuperAdmin() : this.kind() === 'professors' && this.adminAccess.can('ACCOUNT_CREATION'));
  protected readonly kind = computed<UserKind>(() => {
    const k = this.kindParam() as UserKind;
    return this.kinds.some((x) => x.kind === k) ? k : 'students';
  });
  protected readonly label = computed(() => this.kinds.find((k) => k.kind === this.kind())?.label ?? '');
  protected readonly page = linkedSignal({ source: this.kind, computation: () => 0 });
  private readonly version = signal(0);

  protected readonly result = rxResource({
    params: () => ({ kind: this.kind(), page: this.page(), version: this.version() }),
    stream: ({ params }) => this.users.list(params.kind, params.page, PAGE_SIZE),
  });
  protected readonly total = computed(() => valueOf(this.result)?.totalElements ?? 0);
  protected readonly lastPage = computed(() => Math.max(0, Math.ceil(this.total() / PAGE_SIZE) - 1));
  protected readonly query = linkedSignal({ source: this.kind, computation: () => '' });
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const rows = valueOf(this.result)?.content ?? [];
    return q ? rows.filter((u) => `${u.firstName} ${u.lastName} ${u.username} ${userCode(u)}`.toLowerCase().includes(q)) : rows;
  });
  protected readonly code = userCode;
  protected readonly accountId = accountIdOf;

  protected canDelete(u: ManagedUser): boolean {
    return hasLink(u, Rels.DELETE);
  }

  protected canEditPermissions(u: ManagedUser): boolean {
    return hasLink(u, Rels.UPDATE_PERMISSIONS);
  }

  protected isSuperAdmin(u: ManagedUser): boolean {
    return (u as Partial<ManagedAdmin>).superAdmin === true;
  }

  protected async remove(u: ManagedUser): Promise<void> {
    const profile = PROFILE_LABEL[this.kind()];
    const ok = await this.confirm.confirm({
      title: $localize`Remove the ${profile} profile of ${u.firstName} ${u.lastName}?`,
      message: $localize`${u.username} will no longer be able to act as ${profile}. If it is the only profile of the account, the account is deleted too and its owner can no longer sign in.`,
      confirmLabel: $localize`Remove profile`,
      danger: true,
    });
    if (!ok) return;
    this.users.delete(u).subscribe({
      next: () => {
        this.toast.success($localize`Profile removed.`);
        this.version.update((v) => v + 1);
      },
      error: (err: ApiError) => this.toast.error(localErrorMessage(err, $localize`The profile could not be removed.`)),
    });
  }
}
