import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { errorInterceptor } from '../../../core/interceptors/error.interceptor';
import { SessionStore } from '../../../core/session/session.store';
import { PasswordPanelComponent } from './password-panel.component';

describe('PasswordPanelComponent', () => {
  async function fillAndSend(password: string, confirm = password) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(PasswordPanelComponent);
    const page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    (page.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const type = (id: string, value: string) => {
      const input = page.querySelector(id) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type('#current-password', 'the old one');
    type('#new-password', password);
    type('#repeat-password', confirm);
    fixture.detectChanges();
    (page.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    return { fixture, page, http: TestBed.inject(HttpTestingController) };
  }

  it('sends both passwords, forgets the session and goes to the sign-in', async () => {
    const { http } = await fillAndSend('tortoise lamp granite');
    const clear = vi.spyOn(TestBed.inject(SessionStore), 'clear');
    const go = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    const req = http.expectOne('/api/v1/me/password');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ currentPassword: 'the old one', newPassword: 'tortoise lamp granite' });
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(clear).toHaveBeenCalled();
    expect(go).toHaveBeenCalledWith('/login');
  });

  it('stays on the page and says that the current password is wrong', async () => {
    const { fixture, page, http } = await fillAndSend('tortoise lamp granite');
    http.expectOne('/api/v1/me/password').flush(
      { status: 403, title: 'Wrong current password', code: 'CURRENT_PASSWORD_INVALID' },
      { status: 403, statusText: 'Forbidden' },
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('The current password is not correct.');
  });

  it('explains a password refused by a rule only the server can check', async () => {
    const { fixture, page, http } = await fillAndSend('qwertyqwerty');
    http.expectOne('/api/v1/me/password').flush(
      { status: 400, code: 'VALIDATION_FAILED', errors: { newPassword: 'Password is too common or compromised' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('This password is too common');
  });

  it('sends nothing when the password is short or the two differ', async () => {
    const { http } = await fillAndSend('short');
    http.expectNone('/api/v1/me/password');
    TestBed.resetTestingModule();
    const other = await fillAndSend('tortoise lamp granite', 'tortoise lamp basalt');
    other.http.expectNone('/api/v1/me/password');
  });
});
