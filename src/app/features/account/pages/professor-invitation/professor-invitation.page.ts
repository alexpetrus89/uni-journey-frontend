import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { oneTimeCode } from '../../../../core/routing/one-time-link';
import { SessionStore } from '../../../../core/session/session.store';
import { ToastService } from '../../../../shared/services/toast.service';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { MyProfilesService } from '../../services/my-profiles.service';
import { localErrorMessage } from '../../../../core/models/error/error-messages';

const MESSAGES: Partial<Record<ApiError['code'], string>> = {
  INVALID_INVITATION: $localize`This invitation code is not valid for your e-mail, or it was already used.`,
  PROFILE_EXISTS: $localize`Your account already has a professor profile.`,
};

/** /account/professor-invitation: adds a professor profile with an invitation code bound to the account e-mail. */
@Component({
  selector: 'app-professor-invitation',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './professor-invitation.page.html',
})
export class ProfessorInvitationPage implements OnInit {
  /** From the invitation e-mail: /account/professor-invitation#invitation=… */
  readonly invitation = oneTimeCode('invitation');

  protected readonly session = inject(SessionStore);
  private readonly profiles = inject(MyProfilesService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    invitationCode: ['', [Validators.required, Validators.maxLength(32)]],
  });

  protected readonly saving = signal(false);
  protected readonly done = signal(false);
  protected readonly switching = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.form.patchValue({ invitationCode: this.invitation() ?? '' });
  }

  protected get invalid(): boolean {
    const c = this.form.controls.invitationCode;
    return c.touched && c.invalid;
  }

  protected submit(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const invitationCode = this.form.getRawValue().invitationCode.trim().toUpperCase();
    this.profiles.becomeProfessor({ invitationCode }).subscribe({
      next: async () => {
        await this.session.refresh();
        this.saving.set(false);
        this.done.set(true);
      },
      error: (err: ApiError) => {
        this.saving.set(false);
        this.error.set(localErrorMessage(err, $localize`The professor profile could not be created.`, MESSAGES));
      },
    });
  }

  protected async switchToProfessor(): Promise<void> {
    this.switching.set(true);
    try {
      await this.session.setActiveRole('ROLE_PROFESSOR');
      await this.router.navigateByUrl(this.session.home());
    } catch (err) {
      this.switching.set(false);
      this.toast.error(localErrorMessage(err as ApiError, $localize`The role could not be switched.`));
    }
  }
}
