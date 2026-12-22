import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import { AdminRequirement, allows } from '../../../../core/session/admin-access.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { SessionStore } from '../../../../core/session/session.store';
import { VAULT_UI_URL } from '../../../../layout/app-shell/nav';
import { greeting } from '../../../../shared/greeting';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { USER_KINDS, UserKind } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';
import { InviteProfessorComponent } from '../invite-professor/invite-professor.component';

const KIND_REQUIREMENT: Readonly<Record<UserKind, AdminRequirement>> = {
  students: 'STUDENTS',
  professors: 'PROFESSORS',
  admins: 'SUPER',
};

@Component({
  selector: 'app-admin-home',
  imports: [RouterLink, PageHeaderComponent, InviteProfessorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-home.page.html',
})
export class AdminHomePage {
  private readonly users = inject(AdminUsersService);
  protected readonly session = inject(SessionStore);
  protected readonly greeting = greeting();
  protected readonly adminAccess = inject(AdminAccessStore);
  protected readonly vaultUrl = VAULT_UI_URL;

  /** The lists this admin may open: students and professors by permission, admins for the super admin. */
  protected readonly kinds = computed(() => {
    const access = this.adminAccess.access();
    return USER_KINDS.filter((k) => allows(access, KIND_REQUIREMENT[k.kind]));
  });
  protected readonly canCreate = computed(() => this.adminAccess.can('ACCOUNT_CREATION') || this.adminAccess.isSuperAdmin());

  /** Only the totals of the first page of each allowed list are needed. */
  protected readonly totals = rxResource({
    params: () => ({ kinds: this.kinds().map((k) => k.kind) }),
    stream: ({ params }) => {
      const count = (kind: UserKind) => this.users.list(kind, 1).pipe(map((p) => p.page.totalElements), catchError(() => of(null)));
      if (params.kinds.length === 0) return of({} as Partial<Record<UserKind, number | null>>);
      const requests = Object.fromEntries(params.kinds.map((k) => [k, count(k)]));
      return forkJoin(requests) as unknown as Observable<Partial<Record<UserKind, number | null>>>;
    },
  });
}
