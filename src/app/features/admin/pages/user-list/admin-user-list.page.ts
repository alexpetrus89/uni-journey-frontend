import { Component, computed, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { ToastService } from '../../../../shared/services/toast.service';
import { ManagedUser, USER_KINDS, UserKind, userCode } from '../../models/admin.model';
import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { AdminUsersService } from '../../services/admin-users.service';

const PAGE_SIZE = 20;

@Component({
    selector: 'app-admin-user-list',
    templateUrl: './admin-user-list.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule]
})
export class AdminUserListPage implements OnInit {
  private readonly users = inject(AdminUsersService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly kinds = USER_KINDS;
  readonly kind = signal<UserKind>('students');
  readonly page = signal(0);
  readonly total = signal(0);
  readonly rows = signal<readonly ManagedUser[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly filter = signal('');

  readonly label = computed(() => this.kinds.find(k => k.kind === this.kind())?.label ?? '');
  readonly lastPage = computed(() => Math.max(0, Math.ceil(this.total() / PAGE_SIZE) - 1));
  readonly visible = computed(() => {
    const q = this.filter().trim().toLowerCase();
    if (!q) return this.rows();
    return this.rows().filter(u =>
      `${u.firstName} ${u.lastName} ${u.username} ${userCode(u)}`.toLowerCase().includes(q));
  });

  readonly code = userCode;

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const k = params.get('kind') as UserKind;
      this.kind.set(this.kinds.some(x => x.kind === k) ? k : 'students');
      this.page.set(0);
      this.filter.set('');
      this.load();
    });
  }

  goTo(page: number): void {
    this.page.set(Math.min(Math.max(0, page), this.lastPage()));
    this.load();
  }

  /** Delete is offered only when the backend sends the `delete` link. */
  canDelete(u: ManagedUser): boolean {
    return hasLink(u, Rels.DELETE);
  }

  remove(u: ManagedUser): void {
    if (!confirm(`Delete ${u.firstName} ${u.lastName} (${u.username})? This cannot be undone.`)) return;
    this.users.delete(u).subscribe({
      next: () => {
        this.toast.success('Account deleted.');
        this.load();
      },
      error: (err: ApiError) => this.toast.error(err?.message ?? 'Could not delete the account.'),
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.users.list(this.kind(), this.page(), PAGE_SIZE).subscribe({
      next: res => {
        this.rows.set(res.content);
        this.total.set(res.totalElements);
        this.loading.set(false);
      },
      error: (err: ApiError) => {
        this.rows.set([]);
        this.error.set(err?.message ?? 'Could not load the accounts.');
        this.loading.set(false);
      },
    });
  }
}
