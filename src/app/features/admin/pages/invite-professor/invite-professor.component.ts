import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { ProfessorInvitation } from '../../models/admin.model';
import { AdminUsersService } from '../../services/admin-users.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

/** Issues the single-use code a professor needs to register; the backend e-mails it with a link. */
@Component({
  selector: 'app-invite-professor',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel" aria-labelledby="invite-title">
      <header>
        <h2 i18n id="invite-title">Invite a professor</h2>
        <p i18n class="muted">We e-mail the professor a link with a personal code. It works once, with this address only.</p>
      </header>
      <form class="invite" [formGroup]="form" (ngSubmit)="invite()" novalidate>
        <div class="field">
          <label i18n for="invite-email">Professor's e-mail</label>
          <input id="invite-email" type="email" formControlName="email" autocomplete="off" />
          @if (error(); as error) { <span class="field__error">{{ error }}</span> }
        </div>
        <button class="btn btn--primary" type="submit" [disabled]="sending()">@if (sending()) {<ng-container i18n>Creating…</ng-container>} @else {<ng-container i18n>Create invitation</ng-container>}</button>
      </form>
      @if (invitation(); as inv) {
        <div class="alert alert--success" role="status">
          <i class="fa-solid fa-ticket" aria-hidden="true"></i>
          <span i18n>Invitation sent to {{ inv.email }}. If the e-mail doesn't arrive, pass on this code: <strong class="code">{{ inv.code }}</strong>. Valid until {{ inv.expiresAt.slice(0, 10) }}.</span>
        </div>
      }
    </section>
  `,
  styles: `
    header { display: flex; flex-direction: column; gap: var(--space-1); }
    .invite { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--space-3); margin-bottom: var(--space-4); }
    .field { flex: 1 1 18rem; }
  `,
})
export class InviteProfessorComponent {
  private readonly users = inject(AdminUsersService);

  protected readonly form = inject(NonNullableFormBuilder).group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly invitation = signal<ProfessorInvitation | null>(null);

  protected invite(): void {
    if (this.form.invalid) {
      this.error.set($localize`Enter a valid e-mail address.`);
      return;
    }
    this.error.set(null);
    this.sending.set(true);
    this.users.inviteProfessor(this.form.getRawValue().email).subscribe({
      next: (invitation) => {
        this.sending.set(false);
        this.invitation.set(invitation);
        this.form.reset();
      },
      error: (err: ApiError) => {
        this.sending.set(false);
        this.error.set(err?.errors?.['email'] ?? localErrorMessage(err, $localize`The invitation could not be created.`));
      },
    });
  }
}
