import { ChangeDetectionStrategy, Component, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NonNullableFormBuilder } from '@angular/forms';

import { MunicipalitiesService, MunicipalityIndex } from './municipalities.service';
import { MunicipalityInputComponent } from './municipality-input.component';

const LINES = [
  'Roma|RM|00118 00119 00199', 'Bologna|BO|40121 40122 40141', "Reggio nell'Emilia|RE|42121 42122", 'Bolzano|BZ|39100|Bozen', 'Forlì|FC|47121',
  "L'Aquila|AQ|67100", 'Romano di Lombardia|BG|24058', 'Como|CO|22100', 'Samone|TO|10010', 'Samone|TN|38059', 'Nuova Unione|XX|',
];

describe('MunicipalityIndex', () => {
  const index = new MunicipalityIndex(LINES);
  const names = (text: string) => index.search(text).map((m) => m.name);

  it('starts from the second letter, the exact name first and then the most populated', () => {
    expect(names('r')).toEqual([]);
    expect(names('ro')).toEqual(['Roma', 'Romano di Lombardia']);
    expect(names('samone')).toEqual(['Samone', 'Samone']);
  });

  it('ignores accents, apostrophes and missing prepositions, and knows the second name', () => {
    expect(names('forli')).toEqual(['Forlì']);
    expect(names('laquila')).toEqual(["L'Aquila"]);
    expect(names('aquila')).toEqual(["L'Aquila"]);
    expect(names('Reggio Emilia')).toEqual(["Reggio nell'Emilia"]);
    expect(names('boz')).toEqual(['Bolzano']);
  });

  it('finds a whole name only when it is the only one', () => {
    expect(index.find('BOLZANO')?.postcodes).toEqual(['39100']);
    expect(index.find('Samone')).toBeNull();
    expect(index.find('Rom')).toBeNull();
    expect(index.find('')).toBeNull();
  });
});

describe('municipalities.json', () => {
  it('holds every municipality with its postcodes', async () => {
    const index = await TestBed.inject(MunicipalitiesService).load();

    expect(index.find('Bari')).toEqual(expect.objectContaining({ province: 'BA', postcodes: expect.arrayContaining(['70121', '70126']) }));
    expect(index.search('rom')[0].name).toBe('Roma');
  });
});

@Component({
  imports: [MunicipalityInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-municipality-input inputId="city" [city]="form.controls.city" [postcode]="form.controls.zip" [country]="form.controls.country" />`,
})
class HostComponent {
  readonly form = inject(NonNullableFormBuilder).group({ city: '', zip: '', country: 'IT' });
  readonly field = viewChild.required(MunicipalityInputComponent);
}

describe('MunicipalityInputComponent', () => {
  async function render(load: () => Promise<MunicipalityIndex> = () => Promise.resolve(new MunicipalityIndex(LINES))) {
    TestBed.configureTestingModule({ providers: [{ provide: MunicipalitiesService, useValue: { load } }] });
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const input = page.querySelector('input')!;
    const send = async (event: Event) => {
      input.dispatchEvent(event);
      await fixture.whenStable();
    };
    await send(new Event('focus'));
    return {
      form: fixture.componentInstance.form,
      field: fixture.componentInstance.field(),
      input,
      options: () => [...page.querySelectorAll<HTMLElement>('[role=option]')],
      type: (text: string) => {
        input.value = text;
        return send(new Event('input'));
      },
      press: (key: string) => send(new KeyboardEvent('keydown', { key, cancelable: true })),
      leave: () => send(new Event('blur')),
      click: async (option: HTMLElement) => {
        option.click();
        await fixture.whenStable();
      },
    };
  }

  it('a click on a suggestion fills in city and postcode, and Italy as the country', async () => {
    const t = await render();
    t.form.controls.country.setValue('US'); // the browser's region, not a choice
    await t.type('com');
    await t.click(t.options()[0]);

    expect(t.form.getRawValue()).toEqual({ city: 'Como', zip: '22100', country: 'IT' });
    expect(t.form.dirty).toBe(true);
    expect(t.options()).toEqual([]);
    expect(t.field.postcodeHint()).toBeNull();
  });

  it('works from the keyboard and tells assistive technology which option is active', async () => {
    const t = await render();
    await t.type('ro');
    expect(t.input.getAttribute('aria-expanded')).toBe('true');
    expect(t.input.getAttribute('aria-activedescendant')).toBeNull();
    await t.press('ArrowDown');
    await t.press('ArrowDown');
    expect(t.input.getAttribute('aria-activedescendant')).toBe(t.options()[1].id);
    await t.press('Enter');

    expect(t.form.getRawValue()).toEqual({ city: 'Romano di Lombardia', zip: '24058', country: 'IT' });
    expect(t.input.getAttribute('aria-expanded')).toBe('false');
  });

  it('Escape closes the list and keeps the text', async () => {
    const t = await render();
    await t.type('ro');
    await t.press('Escape');

    expect(t.options()).toEqual([]);
    expect(t.form.controls.city.value).toBe('ro');
  });

  it('the whole name is enough: leaving the field fills in the postcode', async () => {
    const t = await render();
    await t.type('forli');
    await t.leave();

    expect(t.form.getRawValue()).toEqual({ city: 'Forlì', zip: '47121', country: 'IT' });
  });

  it('a city with several postcodes gets the first one and a hint, until the city changes', async () => {
    const t = await render();
    await t.type('Bologna');
    await t.leave();
    expect(t.form.controls.zip.value).toBe('40121');
    expect(t.field.postcodeHint()).toContain('from 40121 to 40141');

    t.form.reset({ city: 'Como', zip: '22100', country: 'IT' });
    expect(t.field.postcodeHint()).toBeNull();
  });

  it('a postcode corrected by the user stays, as long as the city does not change', async () => {
    const t = await render();
    await t.type('Como');
    await t.leave();
    t.form.controls.zip.setValue('22101');
    await t.leave();
    expect(t.form.controls.zip.value).toBe('22101');

    t.form.controls.zip.setValue('40141');
    await t.type('Bologna');
    await t.leave();
    expect(t.form.controls.zip.value).toBe('40141'); // one of Bologna's
  });

  it('a city that is not in the list stays as typed, without the postcode of the previous one', async () => {
    const t = await render();
    await t.type('Como');
    await t.leave();
    await t.type('Comoville');
    await t.leave();

    expect(t.form.getRawValue()).toEqual({ city: 'Comoville', zip: '', country: 'IT' });
  });

  it('suggests nothing to who has chosen another country', async () => {
    const t = await render();
    t.form.controls.country.setValue('FR');
    t.form.controls.country.markAsDirty();
    await t.type('Como');
    expect(t.options()).toEqual([]);
    await t.leave();

    expect(t.form.getRawValue()).toEqual({ city: 'Como', zip: '', country: 'FR' });
  });

  it('is a plain text field when the list cannot be loaded', async () => {
    const t = await render(() => Promise.reject(new Error('offline')));
    await t.type('Como');
    await t.leave();

    expect(t.options()).toEqual([]);
    expect(t.form.controls.city.value).toBe('Como');
  });

  it('what is typed in the postcode while the list loads wins', async () => {
    let ready!: (index: MunicipalityIndex) => void;
    const loading = new Promise<MunicipalityIndex>((resolve) => (ready = resolve));
    const t = await render(() => loading);
    await t.type('Roma');
    await t.leave();
    t.form.controls.zip.setValue('00100');
    ready(new MunicipalityIndex(LINES));
    await loading;

    expect(t.form.controls.zip.value).toBe('00100');
  });
});
