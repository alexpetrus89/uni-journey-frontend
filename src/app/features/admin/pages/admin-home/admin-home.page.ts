import { Component, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { AuthService } from '../../../../core/services/auth/auth.service';
import { USER_KINDS, UserKind } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';

@Component({
    selector: 'app-admin-home',
    templateUrl: './admin-home.page.html',
    styleUrls: ['../../../../shared/styles/management.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterModule]
})
export class AdminHomePage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly users = inject(AdminUsersService);

  readonly kinds = USER_KINDS;
  readonly username = signal('Administrator');
  readonly totals = signal<Partial<Record<UserKind, number>>>({});

  ngOnInit(): void {
    this.authService.getUserProfile().subscribe(p => p?.username && this.username.set(p.username));
    const count = (kind: UserKind) =>
      this.users.list(kind, 0, 1).pipe(map(p => p.totalElements), catchError(() => of(undefined)));
    forkJoin({ students: count('students'), professors: count('professors'), admins: count('admins') })
      .subscribe(t => this.totals.set(t as Partial<Record<UserKind, number>>));
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => (globalThis.location.href = '/home'),
      error: () => (globalThis.location.href = '/home'),
    });
  }
}
