import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MonitoringPage } from './monitoring.page';

describe('MonitoringPage', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function render(ok: (url: string) => boolean) {
    vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve({ ok: ok(url) } as Response)));
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(MonitoringPage);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve)); // let the fetch promises settle
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows which tools answer through nginx', async () => {
    const page = await render((url) => !url.includes('/alloy/'));

    const states = [...page.querySelectorAll('.status__item')].map((li) => li.getAttribute('data-status'));
    expect(states).toEqual(['up', 'up', 'down', 'up', 'up']);
  });

  it('opens every tool with an interface in a new tab, never Loki', async () => {
    const page = await render(() => true);

    const opens = [...page.querySelectorAll<HTMLAnchorElement>('a.btn--primary')].map((a) => a.getAttribute('href'));
    expect(opens).toEqual([
      '/observability/grafana/',
      '/observability/prometheus/',
      '/observability/alloy/',
      '/observability/kafka/',
    ]);
    expect([...page.querySelectorAll('a[target="_blank"]')].every((a) => a.getAttribute('rel') === 'noopener')).toBe(true);
  });
});
