import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import { AdminRequirement, allows } from '../../../../core/session/admin-access.model';
import { AdminAccessStore } from '../../../../core/session/admin-access.store';
import { VAULT_UI_URL } from '../../../../layout/app-shell/nav';
import { valueOf } from '../../../../shared/resource';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { greetingByName } from '../../../account/greeting-by-name';
import { USER_KINDS, UserKind } from '../../models/admin.model';
import { actionLabel, NO_AUDIT_FILTERS } from '../../models/audit.model';
import { AccountsService } from '../../services/accounts.service';
import { AdminUsersService } from '../../services/admin-users.service';
import { AuditService } from '../../services/audit.service';
import { BlockedIpsService } from '../../services/blocked-ips.service';
import { InviteProfessorComponent } from '../invite-professor/invite-professor.component';

const KIND_REQUIREMENT: Readonly<Record<UserKind, AdminRequirement>> = {
  students: 'STUDENTS',
  professors: 'PROFESSORS',
  admins: 'SUPER',
};

const LATEST = 5;

/** Where the administrator lands: how many people, what to check, what just happened. Each panel needs its permission. */
@Component({
  selector: 'app-admin-home',
  imports: [DatePipe, RouterLink, PageHeaderComponent, LoadingComponent, InviteProfessorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-home.page.html',
  styles: `.count { font-family: var(--font-serif); font-size: var(--text-xl); font-weight: 600; }`,
})
export class AdminHomePage {
  private readonly users = inject(AdminUsersService);
  private readonly accounts = inject(AccountsService);
  private readonly blockedIps = inject(BlockedIpsService);
  private readonly audit = inject(AuditService);
  protected readonly greeting = greetingByName();
  protected readonly valueOf = valueOf;
  protected readonly actionLabel = actionLabel;
  protected readonly adminAccess = inject(AdminAccessStore);
  protected readonly vaultUrl = VAULT_UI_URL;

  /** The lists this admin may open: students and professors by permission, admins for the super admin. */
  protected readonly kinds = computed(() => {
    const access = this.adminAccess.access();
    return USER_KINDS.filter((k) => allows(access, KIND_REQUIREMENT[k.kind]));
  });
  protected readonly canCreate = computed(() => this.adminAccess.can('ACCOUNT_CREATION') || this.adminAccess.isSuperAdmin());

  protected readonly noPanels = computed(() => {
    const access = this.adminAccess.access();
    return access !== null && !access.superAdmin && access.permissions.length === 0;
  });

  // a panel the admin may not open is never asked for: the call would be refused
  protected readonly seesLocked = computed(() => this.adminAccess.can('ACCOUNTS'));
  protected readonly seesBlocked = computed(() => this.adminAccess.can('BLOCKED_IPS'));
  protected readonly seesAudit = computed(() => this.adminAccess.can('AUDIT_LOG'));
  protected readonly locked = rxResource({ params: () => this.seesLocked() || undefined, stream: () => this.accounts.locked() });
  protected readonly blocked = rxResource({ params: () => this.seesBlocked() || undefined, stream: () => this.blockedIps.list() });
  protected readonly activity = rxResource({ params: () => this.seesAudit() || undefined, stream: () => this.audit.search(NO_AUDIT_FILTERS, LATEST) });
  protected readonly lockedCount = computed(() => valueOf(this.locked)?.length);
  protected readonly blockedCount = computed(() => valueOf(this.blocked)?.length);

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
