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

  it('posts a PROFESSOR to /api/v1/professors with the account data only, no password', async () => {
    const call = firstValueFrom(TestBed.inject(AdminUsersService).registerStaff({ ...account, role: 'PROFESSOR' } as StaffRegistrationRequest));

    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/professors');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(account);
    req.flush({ id: 'u-1', username: account.username, role: 'PROFESSOR', message: 'ok', referenceCode: 'X1' });
    await call;
  });

  it('posts an ADMIN to /api/v1/admins with the account data and the chosen panels', async () => {
    const call = firstValueFrom(TestBed.inject(AdminUsersService).registerStaff(
      { ...account, role: 'ADMIN', permissions: ['STUDENTS', 'AUDIT_LOG'] } as StaffRegistrationRequest));

    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/admins');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ account, permissions: ['STUDENTS', 'AUDIT_LOG'] });
    req.flush({ id: 'u-1', username: account.username, role: 'ADMIN', message: 'ok', referenceCode: 'X1' });
    await call;
  });
});
