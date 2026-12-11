import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../../../../core/interceptors/error.interceptor';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { ServerPage } from './server.page';

describe('ServerPage', () => {
  let answers: boolean[];
  let confirmed: boolean;

  beforeEach(() => {
    vi.useFakeTimers();
    answers = [];
    confirmed = true;
    // the backend's answers to the "are you up?" checks, in order; up once they run out
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: answers.length ? answers.shift() : true })));
    TestBed.configureTestingModule({
      // the real error interceptor: it turns the problem body into the ApiError the page reads
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(), provideRouter([]),
        { provide: ConfirmService, useValue: { confirm: async () => confirmed } }],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  function render() {
    const fixture = TestBed.createComponent(ServerPage);
    fixture.detectChanges();
    return { fixture, page: fixture.nativeElement as HTMLElement, http: TestBed.inject(HttpTestingController) };
  }

  function typePin(fixture: ReturnType<typeof render>['fixture'], pin: string): void {
    const input = fixture.nativeElement.querySelector('#system-pin') as HTMLInputElement;
    input.value = pin;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function button(page: HTMLElement, label: string): HTMLButtonElement {
    return [...page.querySelectorAll('button')].find((b) => b.textContent!.includes(label))!;
  }

  function click(page: HTMLElement, label: string): void {
    [...page.querySelectorAll('button')].find((b) => b.textContent!.includes(label))!.click();
  }

  async function settle(fixture: ReturnType<typeof render>['fixture'], ms = 0): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  }

  it('restarts, waits for the server to go away and come back', async () => {
    answers = [false, false, true];
    const { fixture, page, http } = render();
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Restart the server');
    await settle(fixture);
    const req = http.expectOne('/api/v1/system/restart');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ pin: '123456' });
    req.flush('Restart triggered');
    await settle(fixture);
    expect(page.textContent).toContain('The server is stopping');

    await settle(fixture, ServerPage.POLL_MS);
    expect(page.textContent).toContain('waiting for it to start again');

    await settle(fixture, 2 * ServerPage.POLL_MS);
    expect(page.textContent).toContain('The server is back');
  });

  it('says to run start.ps1 again when nobody restarts it', async () => {
    const { fixture, page, http } = render();
    answers = new Array(ServerPage.WAIT_MS / ServerPage.POLL_MS + 5).fill(false);
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Restart the server');
    await settle(fixture);
    http.expectOne('/api/v1/system/restart').flush('Restart triggered');
    await settle(fixture, ServerPage.WAIT_MS + ServerPage.POLL_MS);

    expect(page.textContent).toContain("hasn't started again");
  });

  it('stops the server and does not wait for it', async () => {
    const { fixture, page, http } = render();
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Stop the server');
    await settle(fixture);
    http.expectOne('/api/v1/system/shutdown').flush('Shutdown triggered');
    await settle(fixture);

    expect(page.textContent).toContain('The server is stopped');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('does nothing when the confirmation is cancelled', async () => {
    confirmed = false;
    const { fixture, page, http } = render();
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Restart the server');
    await settle(fixture);

    http.expectNone('/api/v1/system/restart');
  });

  it('reports a refused request', async () => {
    const { fixture, page, http } = render();
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Restart the server');
    await settle(fixture);
    http.expectOne('/api/v1/system/restart')
      .flush({ status: 403, code: 'SYSTEM_PIN_INVALID', title: 'Wrong system PIN' }, { status: 403, statusText: 'Forbidden' });
    await settle(fixture);

    expect(page.textContent).toContain('Wrong PIN. Nothing was stopped.');
    expect((page.querySelector('#system-pin') as HTMLInputElement).value).toBe('');
  });

  it('keeps both buttons disabled until the PIN has 6 digits', async () => {
    const { fixture, page } = render();
    await settle(fixture);

    expect(button(page, 'Restart the server').disabled).toBe(true);
    typePin(fixture, '12345');
    expect(button(page, 'Stop the server').disabled).toBe(true);
    typePin(fixture, '123456');
    expect(button(page, 'Restart the server').disabled).toBe(false);
    expect(button(page, 'Stop the server').disabled).toBe(false);
  });

  it('says how to set the PIN up when the server has none', async () => {
    const { fixture, page, http } = render();
    await settle(fixture);
    typePin(fixture, '123456');

    click(page, 'Stop the server');
    await settle(fixture);
    http.expectOne('/api/v1/system/shutdown')
      .flush({ status: 503, code: 'SYSTEM_PIN_NOT_CONFIGURED', title: 'x' }, { status: 503, statusText: 'Unavailable' });
    await settle(fixture);

    expect(page.textContent).toContain('SYSTEM_CONTROL_PIN');
  });
});
