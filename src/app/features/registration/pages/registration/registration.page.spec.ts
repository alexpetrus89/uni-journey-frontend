import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import { RegistrationPage } from './registration.page';

describe('RegistrationPage', () => {
  async function render(catalog: Observable<unknown> = of([{ name: 'INGEGNERIA INFORMATICA', graduationClass: 'L-8' }])) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: CatalogService, useValue: { getCatalog: () => catalog } }],
    });
    const fixture = TestBed.createComponent(RegistrationPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http: TestBed.inject(HttpTestingController), page: fixture.nativeElement as HTMLElement };
  }

  function set(page: HTMLElement, id: string, value: string): void {
    const el = page.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
    el.value = value;
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  it('says so when the degree courses cannot be loaded', async () => {
    const { page } = await render(throwError(() => ({ status: 500, code: 'INTERNAL_ERROR' })));

    expect(page.textContent).toContain("The degree courses couldn't be loaded.");
    expect(page.querySelector('form')).not.toBeNull();
  });

  it('shows which step the registration is at', async () => {
    const { page } = await render();

    expect(page.querySelector('[aria-current="step"]')!.textContent).toContain('Your details');
  });

  it('asks for no password: it is chosen from the e-mail link', async () => {
    const { page } = await render();

    expect(page.querySelector('#password')).toBeNull();
    expect(page.querySelector('#confirm')).toBeNull();
  });

  it('sends the form and tells to check the e-mail, whatever is already registered', async () => {
    const { fixture, http, page } = await render();
    set(page, 'degreeCourse', 'INGEGNERIA INFORMATICA');
    set(page, 'username', 'New.Student@example.com');
    set(page, 'firstName', 'Anna');
    set(page, 'lastName', 'Verdi');
    set(page, 'dob', '2004-05-06');
    set(page, 'taxCode', 'vrdnna04e46h501x');
    set(page, 'phone', '+393331234567');
    set(page, 'street', 'Via Roma 1');
    set(page, 'city', 'Roma');
    set(page, 'zip', '00100');
    set(page, 'country', 'IT');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/v1/registration');
    expect(req.request.body).toEqual(expect.objectContaining({
      role: 'STUDENT', username: 'New.Student@example.com', taxCode: 'VRDNNA04E46H501X', degreeCourse: 'INGEGNERIA INFORMATICA',
    }));
    expect(req.request.body).not.toHaveProperty('password');
    req.flush({ message: 'Check your e-mail' }, { status: 202, statusText: 'Accepted' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Check your e-mail');
    expect(page.textContent).toContain('New.Student@example.com');
    expect(page.querySelector('form')).toBeNull();
  });
});
