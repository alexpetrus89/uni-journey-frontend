import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { StaffRegistrationRequest } from '../models/admin.model';
import { AdminUsersService } from './admin-users.service';

describe('AdminUsersService.registerStaff', () => {
  const account = {
    username: 'anna@unijourney.test', firstName: 'Anna', lastName: 'Verdi', dob: '1975-03-02', taxCode: 'VRDNNA75C42H501X',
    street: 'Via Roma 1', city: 'Bari', country: 'IT', zip: '70100', phone: '+39080000000',
  };

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }));

  for (const [role, url] of [['PROFESSOR', '/api/v1/professors'], ['ADMIN', '/api/v1/admins']] as const) {
    it(`posts a ${role} to ${url} with the account data only, no password`, async () => {
      const call = firstValueFrom(TestBed.inject(AdminUsersService).registerStaff({ ...account, role } as StaffRegistrationRequest));

      const req = TestBed.inject(HttpTestingController).expectOne(url);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(account);
      req.flush({ id: 'u-1', username: account.username, role, message: 'ok', referenceCode: 'X1' });
      await call;
    });
  }
});
