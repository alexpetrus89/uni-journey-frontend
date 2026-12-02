import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';

import { SessionStore } from '../../../../core/session/session.store';
import { greeting } from '../../../../shared/greeting';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { USER_KINDS, UserKind } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';
import { InviteProfessorComponent } from '../invite-professor/invite-professor.component';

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
  protected readonly kinds = USER_KINDS;

  /** Only the totals of the first page of each list are needed. */
  protected readonly totals = rxResource({
    stream: () => {
      const count = (kind: UserKind) => this.users.list(kind, 0, 1).pipe(map((p) => p.totalElements), catchError(() => of(null)));
      return forkJoin({ students: count('students'), professors: count('professors'), admins: count('admins') });
    },
  });
}
