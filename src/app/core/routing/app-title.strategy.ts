import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { InstitutionStore } from '../institution/institution.store';

/** "Booklet · <short name of the university>": the route title first, so browser tabs stay distinguishable. */
@Injectable()
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly institution = inject(InstitutionStore);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    const university = this.institution.profile().shortName;
    this.title.setTitle(page ? `${page} · ${university}` : university);
  }
}
