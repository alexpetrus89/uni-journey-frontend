import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MyAccount } from '../../models/account.model';
import { MyAccountPage } from './my-account.page';

const ACCOUNT: MyAccount = {
  username: 'mario.rossi@example.com',
  firstName: 'Mario',
  lastName: 'Rossi',
  dob: '1980-05-15',
  taxCode: 'RSSMRA80E15H501Z',
  phone: '+393331234567',
  street: 'Via Roma 1',
  zipCode: '20121',
  city: 'Milano',
  country: 'IT',
  roles: ['ROLE_STUDENT'],
  student: { register: '100001', degreeCourse: 'INGEGNERIA INFORMATICA' },
};

describe('MyAccountPage', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    const fixture = TestBed.createComponent(MyAccountPage);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/v1/me/account').flush(ACCOUNT);
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, http, page: fixture.nativeElement as HTMLElement };
  }

  it('shows identity data and codes read-only, contact details editable', async () => {
    const { page } = await render();

    expect(page.textContent).toContain('RSSMRA80E15H501Z');
    expect(page.textContent).toContain('100001');
    expect(page.querySelector('#taxCode, input[formcontrolname="taxCode"]')).toBeNull();
    expect((page.querySelector('#street') as HTMLInputElement).value).toBe('Via Roma 1');
    expect((page.querySelector('#phone') as HTMLInputElement).value).toBe('+393331234567');
  });

  it('sends only the contact details', async () => {
    const { fixture, http, page } = await render();
    const city = page.querySelector('#city') as HTMLInputElement;
    city.value = 'Torino';
    city.dispatchEvent(new Event('input'));
    const phone = page.querySelector('#phone') as HTMLInputElement;
    phone.value = '+39 011 1234567';
    phone.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (page.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    const req = http.expectOne('/api/v1/me/account/contact');

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ street: 'Via Roma 1', zipCode: '20121', city: 'Torino', country: 'IT', phone: '+390111234567' });
    req.flush({ ...ACCOUNT, city: 'Torino', phone: '+390111234567' });
  });
});
