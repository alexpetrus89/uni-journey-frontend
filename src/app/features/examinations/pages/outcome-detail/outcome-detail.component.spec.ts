import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { OutcomeDetailComponent } from './outcome-detail.component';

const LINKS = { accept: { href: '/api/v1/a' }, resolve: { href: '/api/v1/r' } };
const outcome = (change: object = {}, appeal: object = {}) => ({
  id: 1, register: '1', present: true, grade: 30, withHonors: false, _links: LINKS,
  appeal: { id: 1, course: 'physics', courseCfu: 6, degreeCourse: 'D', date: '2026-12-19', description: '', students: [], ...appeal }, ...change,
});

describe('OutcomeDetailComponent', () => {
  async function render(answer: object) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(OutcomeDetailComponent);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
    for (const request of TestBed.inject(HttpTestingController).match(() => true)) {
      const booklet = request.request.url.includes('booklet');
      request.flush(booklet ? { _embedded: { examinations: [{ courseName: 'algebra', courseCfu: 6, grade: 24, date: '2026-01-01' }] } } : answer);
    }
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent.replace(/\s+/g, ' ');
  }

  it('shows what accepting does to the average', async () => {
    expect(await render(outcome())).toMatch(/Your average now ?24.*If you accept ?27/);
  });

  it.each([
    ['a module, whose grade does not enter the average by itself', outcome({}, { module: { id: 'm', name: 'waves', cfu: 3 } })],
    ['a grade already decided', outcome({ _links: {} })],
  ])('not for %s', async (_case, answer) => {
    expect(await render(answer)).not.toContain('If you accept');
  });
});
