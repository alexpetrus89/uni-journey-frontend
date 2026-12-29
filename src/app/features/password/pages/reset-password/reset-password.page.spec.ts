import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PasswordPolicyStore } from '../../../../core/password-policy/password-policy.store';
import { ResetPasswordPage } from './reset-password.page';

describe('ResetPasswordPage', () => {
  async function render(url: string) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'reset-password', component: ResetPasswordPage }], withComponentInputBinding()),
        { provide: PasswordPolicyStore, useValue: { rules: signal([]) } }],
    });
    const { fixture } = await RouterTestingHarness.create(url);
    await fixture.whenStable();
    return { fixture, http: TestBed.inject(HttpTestingController), page: fixture.nativeElement as HTMLElement };
  }

  async function choose(fixture: Awaited<ReturnType<typeof render>>['fixture'], page: HTMLElement, password: string) {
    for (const id of ['password', 'confirm']) {
      const input = page.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = password;
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/password/reset');
    expect(req.request.body).toEqual({ token: 'tok-1', password });
    req.flush(null);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('is a password reset by default', async () => {
    const { fixture, page } = await render('/reset-password#token=tok-1');

    expect(page.querySelector('h1')!.textContent).toContain('Choose a new password');
    await choose(fixture, page, 'Secret#2026x');
    expect(page.textContent).toContain('Your password has been changed.');
  });

  it('is the first password of an account created by an administrator with ?setup=1', async () => {
    const { fixture, page } = await render('/reset-password?setup=1#token=tok-1');

    expect(page.querySelector('h1')!.textContent).toContain('Choose your password');
    expect(page.textContent).toContain('Your UniJourney account is ready');
    await choose(fixture, page, 'Secret#2026x');
    expect(page.textContent).toContain('Your password is set: you can sign in.');
  });
});
