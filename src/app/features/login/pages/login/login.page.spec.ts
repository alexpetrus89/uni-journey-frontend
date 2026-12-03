import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ApiError } from '../../../../core/models/error/api-error.model';
import { SessionStore } from '../../../../core/session/session.store';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  async function failWith(code: ApiError['code']) {
    const error = { code, message: 'x' } as ApiError;
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: SessionStore, useValue: { login: () => Promise.reject(error), home: () => '/' } }],
    });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    for (const [id, value] of [['username', 'mario.rossi@example.com'], ['password', 'whatever']]) {
      const input = page.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    return page;
  }

  it('explains an expired password and links to the reset', async () => {
    const page = await failWith('PASSWORD_EXPIRED');

    const alert = page.querySelector('.alert--warning')!;
    expect(alert.textContent).toContain('Your password has expired');
    expect(alert.querySelector('a')!.getAttribute('href')).toBe('/forgot-password');
    expect(page.querySelector('.alert--danger')).toBeNull();
  });

  it('keeps one generic message for every other failure', async () => {
    const page = await failWith('INVALID_CREDENTIALS');

    expect(page.querySelector('.alert--danger')!.textContent).toContain('The username or password is not correct.');
    expect(page.querySelector('.alert--warning')).toBeNull();
  });
});
