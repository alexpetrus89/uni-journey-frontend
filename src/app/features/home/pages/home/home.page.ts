import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../../../../core/session/session.store';

interface SampleEntry {
  readonly course: string;
  readonly cfu: number;
  readonly grade: string;
  readonly honours?: boolean;
  readonly date: string;
}

/** Public landing page. The visual is a page of the booklet: the thing students care about most. */
@Component({
  selector: 'app-home',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  protected readonly session = inject(SessionStore);

  protected readonly sample: readonly SampleEntry[] = [
    { course: $localize`Mathematical analysis I`, cfu: 12, grade: '27', date: $localize`14 Feb` },
    { course: $localize`Programming fundamentals`, cfu: 9, grade: '30', honours: true, date: $localize`21 Feb` },
    { course: $localize`Linear algebra`, cfu: 6, grade: '25', date: $localize`18 Jun` },
    { course: $localize`Computer architecture`, cfu: 9, grade: '28', date: $localize`2 Jul` },
  ];

  /** CFU-weighted, one decimal: the same rule the real booklet uses. */
  protected readonly sampleAverage = (
    this.sample.reduce((sum, e) => sum + Number(e.grade) * e.cfu, 0) / this.sample.reduce((sum, e) => sum + e.cfu, 0)
  ).toFixed(1);
}
