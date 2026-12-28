import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { MunicipalitiesService, Municipality, MunicipalityIndex } from './municipalities.service';

/** The country select holds ISO codes; older accounts may hold a name. */
const ITALY = ['IT', 'ITALIA', 'ITALY'];

/**
 * City field with suggestions (WAI-ARIA combobox with list autocomplete). Choosing an Italian
 * municipality, or typing its whole name, also fills in the postcode; every field stays editable, and
 * a city that is not in the list (abroad, or a new municipality) is accepted as typed.
 */
@Component({
  selector: 'ui-municipality-input',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input [id]="inputId()" [formControl]="city()" autocomplete="off" maxlength="50" role="combobox" aria-autocomplete="list"
           [attr.aria-expanded]="open()" [attr.aria-controls]="open() ? listId() : null"
           [attr.aria-activedescendant]="open() && active() >= 0 ? optionId(active()) : null"
           [attr.aria-invalid]="!!errorId()" [attr.aria-describedby]="errorId()"
           (focus)="load()" (input)="typed($any($event.target).value)" (keydown)="key($event)" (blur)="left()" />
    @if (open()) {
      <ul role="listbox" [id]="listId()" i18n-aria-label aria-label="Municipalities">
        @for (m of suggestions(); track m; let i = $index) {
          <!-- mousedown would take the focus from the field; the keyboard works on the input (aria-activedescendant) -->
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
          <li role="option" [id]="optionId(i)" [attr.aria-selected]="i === active()" (mousedown)="$event.preventDefault()" (click)="choose(m)">
            <span>{{ m.name }}@if (m.otherName) { <span class="other"> / {{ m.otherName }}</span> }</span>
            <span class="province">{{ m.province }}</span>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; position: relative; }
    ul { position: absolute; z-index: 20; inset: calc(100% + var(--space-1)) 0 auto; margin: 0; padding: var(--space-1); list-style: none;
         max-height: 20rem; overflow-y: auto; background: var(--color-surface); border: 1px solid var(--color-line-strong);
         border-radius: var(--radius-md); box-shadow: var(--shadow-overlay); }
    li { display: flex; justify-content: space-between; align-items: center; gap: var(--space-3); min-height: 2.5rem;
         padding: var(--space-1) var(--space-3); border-radius: var(--radius-sm); cursor: pointer; }
    li:hover { background: var(--color-surface-sunken); }
    li[aria-selected='true'] { background: var(--color-primary-soft); }
    .other, .province { color: var(--color-ink-muted); font-size: var(--text-sm); }
  `,
})
export class MunicipalityInputComponent implements OnInit {
  private readonly service = inject(MunicipalitiesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly inputId = input.required<string>();
  readonly city = input.required<FormControl<string>>();
  readonly postcode = input.required<FormControl<string>>();
  readonly country = input.required<FormControl<string>>();
  /** Id of the error shown under the field, while there is one. */
  readonly errorId = input<string | null>(null);

  private readonly index = signal<MunicipalityIndex | null>(null);
  /** What the user is typing; null when the list is closed (chosen, left, Escape). */
  private readonly query = signal<string | null>(null);
  private readonly chosen = signal<Municipality | null>(null);
  /** The text changed by hand since the last choice: leaving the field looks it up. */
  private edited = false;
  /** The postcode written here and not by the user. */
  private filled: string | null = null;

  protected readonly active = signal(-1);
  protected readonly listId = computed(() => `${this.inputId()}-list`);
  protected readonly suggestions = computed(() => this.index()?.search(this.query() ?? '') ?? []);
  protected readonly open = computed(() => this.suggestions().length > 0);

  /** Shown by the page under the postcode: a big city has one per area, and only the user knows which. */
  readonly postcodeHint = computed(() => {
    const m = this.chosen();
    return m && m.postcodes.length > 1
      ? $localize`${m.name}:city: has several postcodes, from ${m.postcodes[0]}:first: to ${m.postcodes[m.postcodes.length - 1]}:last:. Check the one of your street.`
      : null;
  });

  ngOnInit(): void {
    // also when the page resets the form
    this.city().valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      if (value !== this.chosen()?.name) this.chosen.set(null);
    });
  }

  protected optionId(i: number): string {
    return `${this.listId()}-${i}`;
  }

  protected load(): void {
    // without the list the field is a plain text field
    this.service.load().then((index) => this.index.set(index), () => undefined);
  }

  protected typed(text: string): void {
    this.edited = true;
    this.active.set(-1);
    // no Italian suggestions to who has just chosen another country
    this.query.set(this.country().dirty && !this.inItaly() ? null : text);
  }

  protected key(event: KeyboardEvent): void {
    if (!this.open()) return;
    const count = this.suggestions().length;
    // -1 = back in the text, as the ARIA pattern asks
    if (event.key === 'ArrowDown') this.active.update((i) => (i + 1 < count ? i + 1 : -1));
    else if (event.key === 'ArrowUp') this.active.update((i) => (i < 0 ? count - 1 : i - 1));
    else if (event.key === 'Escape') this.query.set(null);
    else if (event.key === 'Enter' && this.active() >= 0) this.choose(this.suggestions()[this.active()]);
    else return;
    event.preventDefault();
  }

  protected choose(m: Municipality): void {
    this.query.set(null);
    this.apply(m);
    if (!this.inItaly()) change(this.country(), 'IT');
  }

  /** Whoever types the whole name and goes on gets the postcode too. */
  protected left(): void {
    this.query.set(null);
    if (!this.edited) return;
    const index = this.index();
    if (index) {
      this.lookUp(index);
      return;
    }
    // the list is still loading: what the user writes meanwhile wins
    const city = this.city().value;
    const postcode = this.postcode().value;
    this.service.load().then((loaded) => {
      if (this.edited && this.city().value === city && this.postcode().value === postcode) this.lookUp(loaded);
    }, () => undefined);
  }

  private lookUp(index: MunicipalityIndex): void {
    this.edited = false;
    const found = !this.country().value || this.inItaly() ? index.find(this.city().value) : null;
    if (found) {
      this.apply(found);
      if (!this.country().value) change(this.country(), 'IT');
    } else if (this.filled && this.postcode().value === this.filled) {
      change(this.postcode(), ''); // it belonged to the previous city
      this.filled = null;
    }
  }

  private apply(m: Municipality): void {
    this.edited = false;
    this.chosen.set(m);
    change(this.city(), m.name);
    if (m.postcodes.includes(this.postcode().value)) return; // already right, maybe chosen by the user
    this.filled = m.postcodes[0] ?? '';
    change(this.postcode(), this.filled);
  }

  private inItaly(): boolean {
    return ITALY.includes(this.country().value.toUpperCase());
  }
}

/** As if the user had typed it: the pages enable "Save" on a dirty form. */
function change(control: FormControl<string>, value: string): void {
  if (control.value === value) return;
  control.setValue(value);
  control.markAsDirty();
}
