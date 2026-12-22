import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { SessionChannel } from './session-channel.service';
import { SessionUser } from './session.model';
import { SessionStore } from './session.store';
import { SessionSync } from './session-sync.service';

const STUDENT: SessionUser = { username: 'eve@uni.it', roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], activeRole: 'ROLE_STUDENT' };

describe('SessionSync', () => {
  /** Another tab changed the session: this one knew `before`, the backend now answers `after`. */
  async function change(before: SessionUser | null, after: SessionUser | null) {
    let notify: () => void = () => undefined;
    const navigateByUrl = vi.fn(() => Promise.resolve(true));
    const reload = vi.fn();
    const refresh = vi.fn(() => Promise.resolve(after));
    TestBed.configureTestingModule({
      providers: [
        { provide: SessionChannel, useValue: { onChange: (listener: () => void) => (notify = listener) } },
        { provide: SessionStore, useValue: { user: () => before, refresh } },
        { provide: Router, useValue: { url: '/study_plan/read', navigateByUrl } },
        { provide: DOCUMENT, useValue: { location: { reload }, querySelectorAll: () => [] } },
      ],
    });
    TestBed.inject(SessionSync).start();
    notify();
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve));
    return { navigateByUrl, reload };
  }

  it.each<[string, SessionUser | null, SessionUser | null]>([
    ['sign-out', STUDENT, null],
    ['role switch', STUDENT, { ...STUDENT, activeRole: 'ROLE_ADMIN' }],
    ['sign-in', null, STUDENT],
  ])('%s: the guards decide again about the page on screen', async (_name, before, after) => {
    const { navigateByUrl, reload } = await change(before, after);

    expect(navigateByUrl).toHaveBeenCalledWith('/study_plan/read', { onSameUrlNavigation: 'reload' });
    expect(reload).not.toHaveBeenCalled();
  });

  it('another person: the page is loaded from scratch', async () => {
    const { navigateByUrl, reload } = await change(STUDENT, { ...STUDENT, username: 'bob@uni.it' });

    expect(reload).toHaveBeenCalled();
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('nothing changed for this tab: it is left alone', async () => {
    const { navigateByUrl, reload } = await change(STUDENT, { ...STUDENT });

    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });
});
