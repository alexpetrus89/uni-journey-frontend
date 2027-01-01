import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ErrorHandler, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { errorInterceptor } from '../core/interceptors/error.interceptor';
import { MyAccountPage } from './account/pages/my-account/my-account.page';
import { AuditLogPage } from './admin/pages/audit-log/audit-log.page';
import { AdminUserListPage } from './admin/pages/user-list/admin-user-list.page';
import { OutcomeDetailComponent } from './examinations/pages/outcome-detail/outcome-detail.component';
import { AppealResultsPage } from './professor/pages/appeal-results/appeal-results.page';
import { ProfessorAppealsPage } from './professor/pages/appeals/professor-appeals.page';
import { ProfessorHomePage } from './professor/pages/professor-home/professor-home.page';
import { StudentHomePage } from './student/pages/home/student-home.page';
import { CareersPage } from './careers/pages/careers/careers.page';
import { CreditRecognitionPage } from './requests/pages/credit-recognition/credit-recognition.page';
import { CreditRecognitionsPage } from './requests/pages/credit-recognitions/credit-recognitions.page';
import { DegreeChangeFormPage } from './requests/pages/degree-change-form/degree-change-form.page';
import { EvaluationPage } from './requests/pages/evaluation/evaluation.page';
import { EvaluationsPage } from './requests/pages/evaluations/evaluations.page';
import { MyRequestsPage } from './requests/pages/my-requests/my-requests.page';
import { StudyPlanPage } from './study_plan/pages/study-plan/study-plan.page';
import { SwapCourseDialogComponent } from './study_plan/pages/study-plan/swap-course-dialog.component';

/**
 * What a page shows when its data cannot be loaded. Reading `resource.value()` in the error state
 * throws during the change detection and leaves the page on "Loading…": these tests keep every
 * page that had the defect from getting it back.
 */
describe('pages whose data cannot be loaded', () => {
  let errors: unknown[];

  /** Renders the page; a call answers `ok(url)` when defined, else `status`. */
  async function render<T>(page: Type<T>, inputs: Record<string, unknown> = {}, status = 500, ok: (url: string) => object | undefined = () => undefined) {
    errors = [];
    TestBed.configureTestingModule({
      rethrowApplicationErrors: false,
      providers: [
        provideRouter([]), provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting(),
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => errors.push(e) } },
        { provide: DialogRef, useValue: { close: () => undefined } },
        { provide: DIALOG_DATA, useValue: { course: { name: 'Physics', degreeCourse: 'Informatics', cfu: 6, _links: { replace: { href: '/api/v1/replace' } } } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(page);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    const answer = () => http.match((r) => !r.url.includes('client-errors')).forEach((request) => {
      const body = ok(request.request.url);
      if (body) request.flush(body);
      else request.flush({ status, title: 'Error' }, { status, statusText: 'Error' });
    });
    answer();
    // what the page shows with the answers may have calls of its own
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    answer();
    await settle(fixture);
    return text(fixture);
  }

  async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const text = (fixture: ComponentFixture<unknown>) => (fixture.nativeElement as HTMLElement).textContent.replace(/\s+/g, ' ');

  it.each<[string, Type<unknown>, Record<string, unknown>, string[]]>([
    ['student home', StudentHomePage, {}, ["Your bookings couldn't be loaded", "Your results couldn't be loaded"]],
    ['study plan', StudyPlanPage, {}, ["Your study plan couldn't be loaded"]],
    ['careers', CareersPage, {}, ["Your careers couldn't be loaded"]],
    ['my requests', MyRequestsPage, {}, ["Your requests couldn't be loaded", "The credits you had already earned couldn't be loaded"]],
    ['requests to evaluate', EvaluationsPage, {}, ["The requests couldn't be loaded"]],
    ['request to evaluate', EvaluationPage, { id: 'r1' }, ["This request couldn't be opened"]],
    ['credits to evaluate', CreditRecognitionsPage, {}, ["The files couldn't be loaded"]],
    ['credits of a student', CreditRecognitionPage, { id: 'f1' }, ["This file couldn't be opened"]],
    ['degree change', DegreeChangeFormPage, {}, ["The form couldn't be loaded"]],
    ['outcome detail', OutcomeDetailComponent, { id: '1' }, ["This result couldn't be loaded"]],
    ['professor home', ProfessorHomePage, {}, ["Your sessions couldn't be loaded", "Your courses couldn't be loaded"]],
    ['professor appeals', ProfessorAppealsPage, {}, ["Your sessions couldn't be loaded", "Your courses couldn't be loaded"]],
    ['appeal results', AppealResultsPage, { id: '1' }, ["The booked students couldn't be loaded"]],
    ['audit log', AuditLogPage, {}, ["The audit log couldn't be loaded"]],
    ['user list', AdminUserListPage, { kind: 'students' }, ["Accounts couldn't be loaded"]],
    ['my account', MyAccountPage, {}, ["Your account couldn't be loaded"]],
    ['swap course dialog', SwapCourseDialogComponent, {}, ["The courses of this degree couldn't be loaded"]],
  ])('%s says so', async (_name, page, inputs, messages) => {
    const shown = await render(page, inputs);

    for (const message of messages) expect(shown).toContain(message);
    expect(shown).not.toContain('Loading');
    expect(errors).toEqual([]);
  });

  it('student home: one failed call leaves the other panels working', async () => {
    const shown = await render(StudentHomePage, {}, 500, (url) => (url.endsWith('/study-plan') ? undefined : {}));

    expect(shown).toContain('No exam booked.');
    expect(shown).toContain('No result is waiting for you.');
    expect(errors).toEqual([]);
  });

  it('study plan: without the booklet the courses are shown, and no figure is invented', async () => {
    const plan = { ordering: 'D.M. 270/04', courses: [{ name: 'algebra', degreeCourse: 'Informatics', cfu: 6, yearOfStudy: 1, mandatoryCourse: true, type: 'MANDATORY' }] };
    const shown = await render(StudyPlanPage, {}, 500, (url) => (url.endsWith('/study-plan') ? plan : undefined));

    expect(shown).toContain('algebra');
    expect(shown).toContain("Your grades couldn't be loaded");
    expect(shown).not.toMatch(/0 \/ 6/);
    expect(errors).toEqual([]);
  });

  it('careers: a graduate is told when the master degree courses cannot be loaded', async () => {
    const career = {
      careerId: 'c1', register: '100013', degreeCourse: { id: 'd1', name: 'Informatics', graduationClass: 'BACHELOR', duration: 3 }, status: 'GRADUATED',
      current: true, enrolledOn: '2023-09-01', graduatedOn: '2026-07-20', finalGrade: 104, finalHonors: false, earnedCfu: 180, totalCfu: 180,
    };
    const careers = { _embedded: { careers: [career] }, _links: { enroll: { href: '/api/v1/student/careers' } } };
    const shown = await render(CareersPage, {}, 500, (url) => (url.endsWith('/student/careers') ? careers : undefined));

    expect(shown).toContain('104 / 110');
    expect(shown).toContain('Continue with a master degree');
    expect(shown).toContain("The degree courses couldn't be loaded");
    expect(errors).toEqual([]);
  });

  it('no invented figures: neither 0 CFU earned nor "no course assigned"', async () => {
    expect(await render(StudentHomePage)).not.toMatch(/0 \/ –/);
    TestBed.resetTestingModule();
    expect(await render(ProfessorAppealsPage)).not.toContain('No course is assigned to you yet');
  });

  it('outcome detail: 404 is a missing result, not a failure of the server', async () => {
    expect(await render(OutcomeDetailComponent, { id: '1' }, 404)).toContain("This result doesn't exist or isn't yours");
  });

  it('swap dialog: the course\'s own degree course stays selectable without the catalog', async () => {
    expect(await render(SwapCourseDialogComponent)).toContain('Informatics');
  });
});
