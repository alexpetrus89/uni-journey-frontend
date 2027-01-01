import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../interceptors/error.interceptor';
import { ErrorService } from '../services/error/error.service';
import { InstitutionStore } from './institution.store';

const LEVANTE = {
  name: 'Università del Levante', englishName: 'Levante University', shortName: 'UniLevante', color: '#7a1f3d', phone: '+39 080 111 1111',
  logoVersion: 'v 1',
};
const CLOSED = { id: 'n1', level: 'WARNING', italian: 'Chiuso', english: 'Closed' };

describe('InstitutionStore', () => {
  function setUp(locale = 'en') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: locale },
      ],
    });
    return { store: TestBed.inject(InstitutionStore), http: TestBed.inject(HttpTestingController) };
  }

  beforeEach(() => sessionStorage.clear());
  afterEach(() => document.getElementById('brand-palette')?.remove());

  it('shows the university in the language of the page', async () => {
    const { store, http } = setUp();
    const loaded = store.load();
    http.expectOne('/api/v1/institution').flush(LEVANTE);
    http.expectOne('/api/v1/institution/notices').flush([CLOSED]);
    await loaded;

    expect(store.name()).toBe('Levante University');
    expect(store.logoUrl()).toBe('/api/v1/institution/logo?v=v%201');
    expect(store.notices()).toEqual([{ id: 'n1', level: 'WARNING', text: 'Closed' }]);
    expect(document.getElementById('brand-palette')!.textContent).toContain('--color-primary:#7a1f3d');
  });

  it('uses the only name there is, and the Italian text for an Italian page', async () => {
    const { store, http } = setUp('it');
    const loaded = store.load();
    http.expectOne('/api/v1/institution').flush({ ...LEVANTE, logoVersion: null });
    http.expectOne('/api/v1/institution/notices').flush([CLOSED]);
    await loaded;

    expect(store.name()).toBe('Università del Levante');
    expect(store.logoUrl()).toBeNull();
    expect(store.notices()[0].text).toBe('Chiuso');
  });

  it('goes on with the default one, without an error on the page, when the backend fails', async () => {
    const { store, http } = setUp();
    const loaded = store.load();
    http.expectOne('/api/v1/institution').flush(null, { status: 500, statusText: 'Error' });
    http.expectOne('/api/v1/institution/notices').error(new ProgressEvent('error'));
    await loaded;

    expect(store.name()).toBe('Uni Journey');
    expect(store.profile().email).toBeUndefined();
    expect(TestBed.inject(ErrorService).currentError()).toBeNull();
  });

  it('does not show again a notice closed in this tab', async () => {
    const { store, http } = setUp();
    const loaded = store.load();
    http.expectOne('/api/v1/institution').flush(LEVANTE);
    http.expectOne('/api/v1/institution/notices').flush([CLOSED]);
    await loaded;

    store.dismiss('n1');

    expect(store.notices()).toEqual([]);
    expect(sessionStorage.getItem('dismissed-notices')).toBe('["n1"]');
  });
});
