import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import { RegistrationService } from '../../services/registration.service';
import { RegistrationPage } from './registration.page';

describe('RegistrationPage', () => {
  async function render(catalog: Observable<unknown> = of([{ name: 'INGEGNERIA INFORMATICA', graduationClass: 'L-8' }]), invitation?: string) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'registration', component: RegistrationPage }]),
        { provide: CatalogService, useValue: { getCatalog: () => catalog } }],
    });
    const { fixture } = await RouterTestingHarness.create('/registration' + (invitation ? `#invitation=${invitation}` : ''));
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
    fixture.detectChanges();
    http.expectOne((r) => r.url === '/api/v1/curricula' && r.params.get('degreeCourse') === 'INGEGNERIA INFORMATICA')
      .flush([{ name: 'Automation', description: null, cfu: 180, courses: [], slots: [] }]);
    await fixture.whenStable();
    page.querySelector<HTMLInputElement>('input[name="curriculum"]')!.click();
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
      role: 'STUDENT', username: 'New.Student@example.com', taxCode: 'VRDNNA04E46H501X', degreeCourse: 'INGEGNERIA INFORMATICA', curriculum: 'Automation',
    }));
    expect(req.request.body).not.toHaveProperty('password');
    req.flush({ message: 'Check your e-mail' }, { status: 202, statusText: 'Accepted' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Check your e-mail');
    expect(page.textContent).toContain('New.Student@example.com');
    expect(page.querySelector('form')).toBeNull();
  });

  it('opens on the professor form with the code of the invitation link', async () => {
    const { page } = await render(undefined, 'ABCD-EFGH-JKMN');

    expect(page.querySelector<HTMLInputElement>('#invitationCode')!.value).toBe('ABCD-EFGH-JKMN');
    expect(page.querySelector('#degreeCourse')).toBeNull();
  });

  it('shows a refused invitation code next to the field and keeps the form', async () => {
    const { fixture, page } = await render(undefined, 'ABCD-EFGH-JKMN');
    const values = {
      username: 'prof@example.com', firstName: 'Anna', lastName: 'Verdi', dob: '1980-05-06', taxCode: 'VRDNNA80E46H501X',
      phone: '+393331234567', street: 'Via Roma 1', city: 'Roma', zip: '00100', country: 'IT',
    };
    Object.entries(values).forEach(([id, value]) => set(page, id, value));
    // the shape the error interceptor hands to the pages
    const register = vi.spyOn(TestBed.inject(RegistrationService), 'register').mockReturnValue(
      throwError(() => ({ status: 400, code: 'INVALID_INVITATION', message: 'x', errors: { invitationCode: 'Invalid or expired invitation code' } })));
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(register).toHaveBeenCalledWith(expect.objectContaining({ role: 'PROFESSOR', invitationCode: 'ABCD-EFGH-JKMN' }));
    const field = page.querySelector('#invitationCode')!.closest('.field')!;
    expect(field.querySelector('.field__error')!.textContent).toContain('This code is not valid for this e-mail');
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Some fields need your attention.');
  });
});
