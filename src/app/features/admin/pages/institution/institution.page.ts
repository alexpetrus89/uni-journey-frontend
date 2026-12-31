import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

import { AA_TEXT, contrast, isColor } from '../../../../core/institution/brand-palette';
import { InstitutionStore } from '../../../../core/institution/institution.store';
import { hasLink, Rels } from '../../../../core/hal/hal.model';
import { ApiError } from '../../../../core/models/error/api-error.model';
import { localErrorMessage } from '../../../../core/models/error/error-messages';
import { ToastService } from '../../../../shared/services/toast.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state.component';
import { LoadingComponent } from '../../../../shared/ui/loading.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header.component';
import { InstitutionSettings, UniversityLanguage } from '../../models/institution-settings.model';
import { InstitutionSettingsService } from '../../services/institution-settings.service';
import { UniversityNoticesComponent } from './university-notices.component';

const MAX_LOGO_BYTES = 256 * 1024;
const LOGO_REFUSED = $localize`This image can't be used: only PNG or JPG, up to 256 KB and 1024 pixels wide and high.`;

/** White text is written on the colour: the same rule as the backend. */
function readable(control: AbstractControl<string>): ValidationErrors | null {
  return isColor(control.value) && contrast(control.value, '#ffffff') >= AA_TEXT ? null : { contrast: true };
}

/**
 * /user_admin/institution: who the university is (pages, e-mails and certificates show it) and the notices on its pages.
 * What is saved is shown at once on this page too.
 */
@Component({
  selector: 'app-institution',
  imports: [ReactiveFormsModule, PageHeaderComponent, LoadingComponent, EmptyStateComponent, UniversityNoticesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './institution.page.html',
  styleUrl: './institution.page.scss',
})
export class InstitutionPage {
  private readonly service = inject(InstitutionSettingsService);
  private readonly toast = inject(ToastService);
  protected readonly institution = inject(InstitutionStore);

  protected readonly settings = rxResource({ stream: () => this.service.settings() });
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    englishName: ['', Validators.maxLength(120)],
    shortName: ['', [Validators.required, Validators.maxLength(30)]],
    color: ['#000000', readable],
    language: ['EN' as UniversityLanguage],
    address: ['', Validators.maxLength(200)],
    phone: ['', [Validators.maxLength(30), Validators.pattern(/^\s*\+?\d[\d ()./-]{3,}\d\s*$/)]],
    email: ['', [Validators.maxLength(120), Validators.email]],
    website: ['', [Validators.maxLength(200), Validators.pattern(/^\s*https:\/\/\S+\s*$/i)]],
  });

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly logoError = signal<string | null>(null);
  protected readonly canRemoveLogo = computed(() => this.settings.hasValue() && hasLink(this.settings.value(), Rels.REMOVE_LOGO));
  /** The version whose values are in the form: a new logo does not undo what is being written. */
  private shown: number | null = null;

  constructor() {
    effect(() => {
      if (this.settings.hasValue()) this.fill(this.settings.value());
    });
  }

  protected invalid(name: keyof typeof this.form.controls): string | null {
    const control = this.form.controls[name];
    return control.touched && control.invalid ? MESSAGES[name] ?? $localize`Required.` : null;
  }

  protected save(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const settings = this.settings.value();
    if (!settings) return;
    this.busy.set(true);
    this.service.save(settings, this.form.getRawValue()).subscribe({
      next: (saved) => this.done(saved, $localize`Profile saved. New e-mails and documents use it from now on.`),
      error: (err: ApiError) => {
        this.busy.set(false);
        this.error.set(localErrorMessage(err, $localize`The profile could not be saved.`));
      },
    });
  }

  protected chooseLogo(event: Event): void {
    const field = event.target as HTMLInputElement;
    const image = field.files?.[0];
    field.value = '';   // choosing the same file again is a new choice
    const settings = this.settings.value();
    if (!image || !settings) return;
    this.logoError.set(null);
    if (image.size > MAX_LOGO_BYTES || !['image/png', 'image/jpeg'].includes(image.type)) {
      this.logoError.set(LOGO_REFUSED);
      return;
    }
    this.busy.set(true);
    this.service.changeLogo(settings, image).subscribe({
      next: (saved) => this.done(saved, $localize`Logo changed.`),
      error: (err: ApiError) => this.logoFailed(err),
    });
  }

  protected removeLogo(): void {
    const settings = this.settings.value();
    if (!settings) return;
    this.logoError.set(null);
    this.busy.set(true);
    this.service.removeLogo(settings).subscribe({
      next: (saved) => this.done(saved, $localize`Logo removed.`),
      error: (err: ApiError) => this.logoFailed(err),
    });
  }

  private logoFailed(err: ApiError): void {
    this.busy.set(false);
    this.logoError.set(localErrorMessage(err, $localize`The logo could not be changed.`,
      { DOMAIN_VALIDATION: LOGO_REFUSED, UNSUPPORTED_MEDIA_TYPE: LOGO_REFUSED, PAYLOAD_TOO_LARGE: LOGO_REFUSED }));
  }

  private done(saved: InstitutionSettings, message: string): void {
    this.busy.set(false);
    this.settings.set(saved);
    void this.institution.load();
    this.toast.success(message);
  }

  private fill(settings: InstitutionSettings): void {
    if (this.shown === settings.version) return;
    this.shown = settings.version;
    this.form.reset({
      name: settings.name, englishName: settings.englishName ?? '', shortName: settings.shortName, color: settings.color,
      language: settings.language, address: settings.address ?? '', phone: settings.phone ?? '', email: settings.email ?? '',
      website: settings.website ?? '',
    });
  }
}

const MESSAGES: Partial<Record<string, string>> = {
  color: $localize`Too light: white text on this colour could not be read. Choose a darker one.`,
  phone: $localize`Digits and spaces, optionally starting with +.`,
  email: $localize`Enter a valid e-mail address.`,
  website: $localize`The address must start with https://.`,
};
