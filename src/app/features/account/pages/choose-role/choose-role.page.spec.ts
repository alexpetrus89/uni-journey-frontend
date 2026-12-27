import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { SessionUser } from '../../../../core/session/session.model';
import { SessionStore } from '../../../../core/session/session.store';
import { ChooseRolePage } from './choose-role.page';

const MULTI: SessionUser = { username: 'eve@uni.it', roles: ['ROLE_PROFESSOR', 'ROLE_STUDENT'], activeRole: null };

describe('ChooseRolePage', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    const load = TestBed.inject(SessionStore).load();
    http.expectOne('/api/v1/auth/me').flush(MULTI);
    await load;
  });

  afterEach(() => http.verify());

  function render(returnUrl?: string) {
    const fixture = TestBed.createComponent(ChooseRolePage);
    if (returnUrl) fixture.componentRef.setInput('returnUrl', returnUrl);
    fixture.detectChanges();
    return fixture;
  }

  it('shows one card per role of the account', () => {
    const titles = [...render().nativeElement.querySelectorAll('.roles h2')].map((h: Element) => h.textContent?.trim());
    expect(titles).toEqual(['Professor', 'Student']);
  });

  it('activates the chosen role, then opens its home', async () => {
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = render();
    const buttons = fixture.nativeElement.querySelectorAll('.roles button') as NodeListOf<HTMLButtonElement>;
    buttons[1].click();

    const req = http.expectOne({ method: 'PUT', url: '/api/v1/auth/active-role' });
    expect(req.request.body).toEqual({ role: 'ROLE_STUDENT' });
    req.flush({ ...MULTI, activeRole: 'ROLE_STUDENT' });
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/user_student/student-home');
  });

  it('goes on to the page the user was opening', async () => {
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = render('/user_professor/appeals');
    (fixture.nativeElement.querySelector('.roles button') as HTMLButtonElement).click();

    http.expectOne('/api/v1/auth/active-role').flush({ ...MULTI, activeRole: 'ROLE_PROFESSOR' });
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/user_professor/appeals');
  });

  it('shows the error and stays when the role is refused', async () => {
    const navigate = vi.spyOn(router, 'navigateByUrl');
    const fixture = render();
    (fixture.nativeElement.querySelector('.roles button') as HTMLButtonElement).click();

    http
      .expectOne('/api/v1/auth/active-role')
      .flush({ status: 403, code: 'ROLE_NOT_GRANTED', detail: 'Not your role.' }, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(navigate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('asks for the second factor before acting as administrator', async () => {
    const load = TestBed.inject(SessionStore).refresh();
    http.expectOne('/api/v1/auth/me').flush({ ...MULTI, roles: ['ROLE_ADMIN', 'ROLE_STUDENT'], secondFactor: 'REQUIRED' });
    await load;
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = render('/user_admin/monitoring');
    (fixture.nativeElement.querySelector('.roles button') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith(['/second-factor'], { queryParams: { returnUrl: '/user_admin/monitoring' } });
  });
});
