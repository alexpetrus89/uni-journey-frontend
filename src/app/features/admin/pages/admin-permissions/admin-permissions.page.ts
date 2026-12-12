import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ADMIN_PANELS, AdminPermission } from '../../../../core/session/admin-access.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { ManagedAdmin } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';

/** The super admin chooses the panels another admin may use (PUT /admins/{id}/permissions). */
@Component({
  selector: 'app-admin-permissions',
  imports: [PageHeaderComponent, LoadingComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-permissions.page.html',
})
export class AdminPermissionsPage {
  private readonly users = inject(AdminUsersService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly panels = ADMIN_PANELS;
  protected readonly admin = rxResource({ params: () => this.id(), stream: ({ params }) => this.users.admin(params) });
  /** Editable only through the `update-permissions` link: never the super admin's. */
  protected readonly editable = computed(() => hasLink(this.admin.value(), Rels.UPDATE_PERMISSIONS));
  protected readonly selected = linkedSignal<ReadonlySet<AdminPermission>>(() => new Set(this.admin.value()?.permissions ?? []));
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected toggle(permission: AdminPermission, granted: boolean): void {
    const next = new Set(this.selected());
    if (granted) next.add(permission);
    else next.delete(permission);
    this.selected.set(next);
  }

  protected save(admin: ManagedAdmin): void {
    this.error.set(null);
    this.saving.set(true);
    const permissions = this.panels.map((p) => p.permission).filter((p) => this.selected().has(p));
    this.users.updatePermissions(admin, permissions).subscribe({
      next: (saved) => {
        this.toast.success($localize`Permissions of ${saved.username} saved: they apply from the next request.`);
        void this.router.navigate(['/user_admin/users/admins']);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(localErrorMessage(err, $localize`The permissions could not be saved.`));
      },
    });
  }
}
