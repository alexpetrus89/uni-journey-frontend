import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { noticeTime } from '../../models/institution-settings.model';
import { InstitutionPage } from './institution.page';

const URL = '/api/v1/institution-settings';
const href = (path: string) => ({ href: `http://h${URL}${path}` });
const SETTINGS = {
  name: 'Università del Levante', shortName: 'UniLevante', color: '#7a1f3d', phone: '+39 080 111 1111', language: 'IT', version: 3,
  _links: { edit: href(''), 'change-logo': href('/logo') },
};
const NOTICE = {
  id: 'n1', level: 'INFO', italian: 'Chiuso', english: 'Closed', startsOn: '2027-01-01', endsOn: '2027-01-06',
  _links: { edit: href('/notices/n1'), delete: href('/notices/n1') },
};
const NOTICES = { _embedded: { notices: [NOTICE] }, _links: { 'add-notice': href('/notices') } };

describe('InstitutionPage', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(InstitutionPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne(URL).flush(SETTINGS);
    await Promise.resolve();
    fixture.detectChanges();
    TestBed.tick();
    http.expectOne(`${URL}/notices`).flush(NOTICES);
    await settle();

    const text = () => page.textContent.replace(/\s+/g, ' ');
    const click = async (label: string) => {
      [...page.querySelectorAll('button')].find((b) => (b.ariaLabel ?? b.textContent.trim()) === label)!.click();
      await settle();
    };
    const write = (id: string, value: string) => {
      const field = page.querySelector<HTMLInputElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
    };
    /** The store reads the public profile again after a change. */
    const refreshed = async () => {
      http.expectOne('/api/v1/institution').flush(SETTINGS);
      http.expectOne('/api/v1/institution/notices').flush([]);
      await settle();
    };
    return { http, page, settle, text, click, write, refreshed };
  }

  it('saves the profile on top of the version read', async () => {
    const { http, page, settle, click, write, refreshed } = await render();
    expect(page.querySelector<HTMLInputElement>('#phone')!.value).toBe('+39 080 111 1111');

    write('phone', '+39 080 222 2222');
    await click('Save the profile');
    const call = http.expectOne(URL);
    expect(call.request.method).toBe('PUT');
    expect(call.request.body).toMatchObject({ phone: '+39 080 222 2222', language: 'IT', address: '', version: 3 });
    call.flush({ ...SETTINGS, phone: '+39 080 222 2222', version: 4 });
    await settle();
    await refreshed();

    expect(page.querySelector<HTMLInputElement>('#phone')!.value).toBe('+39 080 222 2222');
  });

  it('refuses a colour that cannot be read and a website without https, without asking the backend', async () => {
    const { http, text, click, write } = await render();
    write('color', '#ffcc00');
    write('website', 'http://levante.test');
    await click('Save the profile');

    http.expectNone(URL);
    expect(text()).toContain('Too light');
    expect(text()).toContain('must start with https://');
  });

  it('sends the image as it is, and keeps what is being written', async () => {
    const { http, page, settle, write, refreshed } = await render();
    write('name', 'Being written');
    const image = new File([new Uint8Array([1, 2])], 'logo.png', { type: 'image/png' });
    const field = page.querySelector<HTMLInputElement>('#logo')!;
    Object.defineProperty(field, 'files', { value: [image] });
    field.dispatchEvent(new Event('change'));

    const call = http.expectOne(`${URL}/logo`);
    expect(call.request.body).toBe(image);
    call.flush({ ...SETTINGS, logoVersion: 'v1', _links: { ...SETTINGS._links, 'remove-logo': href('/logo') } });
    await settle();
    await refreshed();

    expect(page.querySelector<HTMLInputElement>('#name')!.value).toBe('Being written');
    expect(page.textContent).toContain('Remove the logo');
  });

  it('refuses another kind of file at once', async () => {
    const { http, page, settle, text } = await render();
    const field = page.querySelector<HTMLInputElement>('#logo')!;
    Object.defineProperty(field, 'files', { value: [new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' })] });
    field.dispatchEvent(new Event('change'));
    await settle();

    http.expectNone(`${URL}/logo`);
    expect(text()).toContain('only PNG or JPG');
  });

  it('adds a notice in both languages', async () => {
    const { http, settle, text, click, write, refreshed } = await render();
    expect(text()).toContain('Chiuso');

    await click('New notice');
    write('italian', 'Aperto');
    await click('Save the notice');
    expect(text()).toContain('both languages');

    write('english', 'Open');
    write('startsOn', '2027-02-01');
    write('endsOn', '2027-02-02');
    await click('Save the notice');
    const call = http.expectOne(`${URL}/notices`);
    expect(call.request.body).toEqual({ level: 'INFO', italian: 'Aperto', english: 'Open', startsOn: '2027-02-01', endsOn: '2027-02-02' });
    call.flush({ ...NOTICES, _embedded: { notices: [{ ...NOTICE, id: 'n2', italian: 'Aperto' }, NOTICE] } });
    await settle();
    await refreshed();

    expect(text()).toContain('Aperto');
  });

  it('says when a notice is shown, the two days included', () => {
    const notice = { level: 'INFO', italian: '', english: '', startsOn: '2027-01-01', endsOn: '2027-01-06' } as const;
    expect(['2026-12-31', '2027-01-01', '2027-01-06', '2027-01-07'].map((day) => noticeTime(notice, day))).toEqual(['TO_COME', 'NOW', 'NOW', 'OVER']);
  });
});
