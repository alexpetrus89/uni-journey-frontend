import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';
import { SessionUser } from '../../../../core/session/session.model';
import { SessionStore } from '../../../../core/session/session.store';
import { SecondFactorPage } from './second-factor.page';

const ADMIN: SessionUser = { username: 'a@uni.it', roles: ['ROLE_ADMIN'], activeRole: null, secondFactor: 'REQUIRED' };
const PROVED: SessionUser = { ...ADMIN, activeRole: 'ROLE_ADMIN', secondFactor: 'PROVED' };
const STATUS = '/api/v1/me/second-factor';
const TOTP = `${STATUS}/totp`;
const PASSKEY = { id: 'AQID', label: 'Laptop', synced: false, createdAt: '2026-12-28T10:00:00Z', lastUsedAt: null };

describe('SecondFactorPage', () => {
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function render(user: SessionUser, returnUrl?: string, passkeys: readonly unknown[] = []): Promise<ComponentFixture<SecondFactorPage>> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const load = TestBed.inject(SessionStore).load();
    http.expectOne('/api/v1/auth/me').flush(user);
    await load;
    const fixture = TestBed.createComponent(SecondFactorPage);
    if (returnUrl) fixture.componentRef.setInput('returnUrl', returnUrl);
    fixture.detectChanges();
    if (user.secondFactor === 'REQUIRED') {
      http.expectOne(STATUS).flush({ state: 'REQUIRED', totpEnabledAt: '2026-12-27T10:00:00Z', recoveryCodesLeft: 10, passkeys });
      await settle(fixture);
    }
    return fixture;
  }

  const element = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;

  function type(f: ComponentFixture<unknown>, code: string): void {
    const input = element(f).querySelector<HTMLInputElement>('form input')!;
    input.value = code;
    input.dispatchEvent(new Event('input'));
    element(f).querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
  }

  async function settle(f: ComponentFixture<unknown>): Promise<void> {
    await f.whenStable();
    f.detectChanges();
  }

  /** jsdom has no WebAuthn: a browser that signs whatever it is given. */
  function withPasskeys(credentials: Partial<CredentialsContainer>): void {
    vi.stubGlobal('PublicKeyCredential', { parseRequestOptionsFromJSON: (o: unknown) => o, parseCreationOptionsFromJSON: (o: unknown) => o });
    vi.stubGlobal('navigator', { userAgent: 'Windows', credentials });
  }

  afterEach(() => {
    http.verify();
    vi.unstubAllGlobals();
  });

  it('offers the passkey first and sends what the browser signed', async () => {
    const get = vi.fn().mockResolvedValue({ toJSON: () => ({ id: 'AQID' }) });
    withPasskeys({ get });
    const fixture = await render(ADMIN, undefined, [PASSKEY]);
    element(fixture).querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    http.expectOne('/api/v1/auth/second-factor/passkey/options').flush({ challenge: 'abc' });
    await vi.waitFor(() => expect(get).toHaveBeenCalledWith({ publicKey: { challenge: 'abc' } }));

    const proof = await vi.waitFor(() => http.expectOne('/api/v1/auth/second-factor/passkey'));
    expect(proof.request.body).toEqual({ credential: { id: 'AQID' } });
    proof.flush(PROVED);
    await settle(fixture);
    expect(navigate).toHaveBeenCalledWith('/user_admin/admin-home');
  });

  it('after a cancelled passkey the other ways are still there', async () => {
    withPasskeys({ get: vi.fn().mockRejectedValue(new DOMException('cancelled', 'NotAllowedError')) });
    const fixture = await render(ADMIN, undefined, [PASSKEY]);
    element(fixture).querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    http.expectOne('/api/v1/auth/second-factor/passkey/options').flush({ challenge: 'abc' });
    await settle(fixture);
    expect(element(fixture).querySelector('[role="alert"]')?.textContent).toContain('The passkey was not used');

    [...element(fixture).querySelectorAll('button')].find((b) => b.textContent?.includes('Use the authenticator app'))!.click();
    fixture.detectChanges();
    expect(element(fixture).querySelector('#app-code')).not.toBeNull();
  });

  it('a first passkey shows the recovery codes too', async () => {
    withPasskeys({ create: vi.fn().mockResolvedValue({ toJSON: () => ({ id: 'AQID' }) }) });
    const fixture = await render({ ...ADMIN, secondFactor: 'SETUP_REQUIRED' });
    expect(element(fixture).querySelector<HTMLInputElement>('#passkey-label')!.value).toBe('Windows');
    element(fixture).querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    http.expectOne(`${STATUS}/passkeys/options`).flush({ challenge: 'abc' });

    const registration = await vi.waitFor(() => http.expectOne(`${STATUS}/passkeys`));
    expect(registration.request.body).toEqual({ label: 'Windows', credential: { id: 'AQID' } });
    registration.flush({ recoveryCodes: ['AAAA-BBBB'] });
    await settle(fixture);
    expect(element(fixture).querySelector('.codes li')?.textContent).toBe('AAAA-BBBB');
  });

  it('sends the code without spaces, then opens the page the user was going to', async () => {
    const fixture = await render(ADMIN, '/user_admin/audit');
    type(fixture, '123 456');

    const req = http.expectOne('/api/v1/auth/second-factor');
    expect(req.request.body).toEqual({ method: 'TOTP', code: '123456' });
    req.flush(PROVED);
    await settle(fixture);
    expect(navigate).toHaveBeenCalledWith('/user_admin/audit');
  });

  it('activates ADMIN for an account with several roles', async () => {
    const user: SessionUser = { ...ADMIN, roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' };
    const fixture = await render(user);
    type(fixture, '123456');
    http.expectOne('/api/v1/auth/second-factor').flush({ ...user, secondFactor: 'PROVED' });
    await fixture.whenStable();

    const role = http.expectOne('/api/v1/auth/active-role');
    expect(role.request.body).toEqual({ role: 'ROLE_ADMIN' });
    role.flush({ ...user, activeRole: 'ROLE_ADMIN', secondFactor: 'PROVED' });
    await settle(fixture);
    expect(navigate).toHaveBeenCalledWith('/user_admin/admin-home');
  });

  it('accepts a recovery code and explains a wrong one', async () => {
    const fixture = await render(ADMIN);
    [...element(fixture).querySelectorAll('button')].find((b) => b.textContent?.includes('Use a recovery code'))!.click();
    fixture.detectChanges();
    type(fixture, 'ABCD-EFGH-IJKL-MNOP');

    const req = http.expectOne('/api/v1/auth/second-factor');
    expect(req.request.body).toEqual({ method: 'RECOVERY_CODE', code: 'ABCD-EFGH-IJKL-MNOP' });
    req.flush({ status: 403, code: 'SECOND_FACTOR_INVALID' }, { status: 403, statusText: 'Forbidden' });
    await settle(fixture);
    expect(navigate).not.toHaveBeenCalled();
    expect(element(fixture).querySelector('[role="alert"]')?.textContent).toContain('not correct');
  });

  it('the first time connects the app and shows the recovery codes before going on', async () => {
    const fixture = await render({ ...ADMIN, secondFactor: 'SETUP_REQUIRED' });
    http.expectOne({ method: 'POST', url: TOTP }).flush({ secret: 'ABCDEFGHIJ', qrCode: 'data:image/svg+xml;base64,PHN2Zy8+' });
    await settle(fixture);
    expect(element(fixture).querySelector('.key')?.textContent).toBe('ABCD EFGH IJ');

    type(fixture, '654321');
    const confirmation = http.expectOne(`${TOTP}/confirmation`);
    expect(confirmation.request.body).toEqual({ code: '654321' });
    confirmation.flush({ recoveryCodes: ['AAAA-BBBB', 'CCCC-DDDD'] });
    await settle(fixture);
    expect([...element(fixture).querySelectorAll('.codes li')].map((li) => li.textContent)).toEqual(['AAAA-BBBB', 'CCCC-DDDD']);

    const go = [...element(fixture).querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Continue')!;
    expect(go.disabled).toBe(true);
    element(fixture).querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
    fixture.detectChanges();
    go.click();
    http.expectOne('/api/v1/auth/me').flush(PROVED);
    await settle(fixture);
    expect(navigate).toHaveBeenCalledWith('/user_admin/admin-home');
  });
});
