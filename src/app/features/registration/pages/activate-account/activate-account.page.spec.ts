import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { PasswordPolicyStore } from '../../../../core/password-policy/password-policy.store';
import { ActivateAccountPage } from './activate-account.page';

describe('ActivateAccountPage', () => {
  async function render(token: string | undefined) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'activate', component: ActivateAccountPage }]),
        { provide: PasswordPolicyStore, useValue: { rules: signal([]) } }],
    });
    const { fixture } = await RouterTestingHarness.create('/activate' + (token ? `#token=${token}` : ''));
    await fixture.whenStable();
    return { fixture, http: TestBed.inject(HttpTestingController), page: fixture.nativeElement as HTMLElement };
  }

  function fill(page: HTMLElement, password: string, confirm: string): void {
    for (const [id, value] of [['password', password], ['confirm', confirm]]) {
      const input = page.querySelector<HTMLInputElement>(`#${id}`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
  }

  it('asks to open the e-mail link again when the token is missing', async () => {
    const { page } = await render(undefined);

    expect(page.textContent).toContain('This link is incomplete');
    expect(page.querySelector('form')).toBeNull();
  });

  it('sends the token with the chosen password and shows the reference code', async () => {
    const { fixture, http, page } = await render('tok-1');
    fill(page, 'Secret#2026x', 'Secret#2026x');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/v1/registration/activation');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ token: 'tok-1', password: 'Secret#2026x', confirm: 'Secret#2026x' });
    req.flush({ id: 'u-1', username: 'new@example.com', role: 'STUDENT', message: 'ok', referenceCode: '100042' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.textContent).toContain('Your account is active.');
    expect(page.textContent).toContain('100042');
  });

  it('sends nothing while the two passwords differ', async () => {
    const { fixture, http, page } = await render('tok-1');
    fill(page, 'Secret#2026x', 'Other#2026x');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    http.expectNone('/api/v1/registration/activation');
    expect(page.textContent).toContain('The two passwords are different.');
  });

  it('shows an error and keeps the form for an expired link', async () => {
    const { fixture, http, page } = await render('tok-old');
    fill(page, 'Secret#2026x', 'Secret#2026x');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    http.expectOne('/api/v1/registration/activation').flush(
      { status: 400, code: 'VALIDATION_ERROR', detail: 'The activation link is invalid or has expired.' },
      { status: 400, statusText: 'Bad Request' },
    );
    await fixture.whenStable();
    fixture.detectChanges();

    expect(page.querySelector('.alert--danger')).not.toBeNull();
    expect(page.querySelector('form')).not.toBeNull();
  });
});
