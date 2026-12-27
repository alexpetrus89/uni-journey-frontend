import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { hasLink, HalPage, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { ToastService } from '../../../../shared/services/toast.service';
import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { PagerComponent } from '../../../../shared/ui/pager.component';
import { ManagedAdmin, ManagedUser, USER_KINDS, userCode, UserKind } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { DegreeTitlePipe } from '../../../../shared/pipes/degree.pipe';

const PAGE_SIZE = 20;
const PROFILE_LABEL: Record<UserKind, string> = {
  students: $localize`student`,
  professors: $localize`professor`,
  admins: $localize`administrator`,
};

@Component({
  selector: 'app-admin-user-list',
  imports: [RouterLink, PageHeaderComponent, LoadingComponent, EmptyStateComponent, PagerComponent, DegreeTitlePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-user-list.page.html',
  styles: `
    .initials { font-weight: 650; color: var(--color-ink-muted); }
    .small { overflow-wrap: anywhere; }
  `,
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
  /** The first page of the kind on screen, or a paging link (`rel`) of the page `from`. */
  private readonly request = linkedSignal<{ kind: UserKind; from?: HalPage<ManagedUser>; rel?: string }>(() => ({ kind: this.kind() }));

  protected readonly result = rxResource({
    params: () => this.request(),
    stream: ({ params }) =>
      params.from && params.rel ? this.users.listPage(params.kind, params.from, params.rel) : this.users.list(params.kind, PAGE_SIZE),
  });
  protected readonly current = computed(() => valueOf(this.result));
  protected readonly total = computed(() => this.current()?.page.totalElements ?? 0);
  protected readonly summary = computed(() => $localize`${this.total()}:count: in total`);
  protected readonly query = linkedSignal({ source: this.kind, computation: () => '' });
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const rows = this.current()?.items ?? [];
    return q ? rows.filter((u) => `${u.firstName} ${u.lastName} ${u.username} ${userCode(u)}`.toLowerCase().includes(q)) : rows;
  });
  protected readonly code = userCode;

  protected goTo(rel: string): void {
    const from = this.current();
    if (from) this.request.set({ kind: this.kind(), from, rel });
  }

  protected canDelete(u: ManagedUser): boolean {
    return hasLink(u, Rels.DELETE);
  }

  protected canEditPermissions(u: ManagedUser): boolean {
    return hasLink(u, Rels.UPDATE_PERMISSIONS);
  }

  protected canResetSecondFactor(u: ManagedUser): boolean {
    return hasLink(u, Rels.RESET_SECOND_FACTOR);
  }

  protected isSuperAdmin(u: ManagedUser): boolean {
    return (u as Partial<ManagedAdmin>).superAdmin === true;
  }

  /** For an administrator who lost phone and recovery codes. */
  protected async resetSecondFactor(u: ManagedUser): Promise<void> {
    const ok = await this.confirm.confirm({
      title: $localize`Reset the two-step verification of ${u.firstName} ${u.lastName}?`,
      message: $localize`Do it only after checking who is asking, in person or by phone. ${u.username} loses the administrator area now and sets up a new authenticator app at the next sign-in.`,
      confirmLabel: $localize`Reset verification`,
      danger: true,
    });
    if (!ok) return;
    this.users.resetSecondFactor(u).subscribe({
      next: () => {
        this.toast.success($localize`Two-step verification reset.`);
        this.goTo(Rels.SELF);
      },
      error: (err: ApiError) => this.toast.error(localErrorMessage(err, $localize`The two-step verification could not be reset.`)),
    });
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
        this.goTo(Rels.SELF);
      },
      error: (err: ApiError) => this.toast.error(localErrorMessage(err, $localize`The profile could not be removed.`)),
    });
  }
}
