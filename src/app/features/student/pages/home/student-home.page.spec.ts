import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { StudentHomePage } from './student-home.page';

const isoDay = (offset: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + offset)).toISOString().slice(0, 10);
};
const appeal = (id: number, course: string, offset: number) => ({ id, course, degreeCourse: 'D', description: '', date: isoDay(offset), students: [] });

describe('StudentHomePage', () => {
  async function render(given: Record<string, object>) {
    const answers: Record<string, object> = { '/study-plan': { courses: [], slots: [] }, ...given };
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(StudentHomePage);
    fixture.detectChanges();
    for (const request of TestBed.inject(HttpTestingController).match(() => true)) {
      const key = Object.keys(answers).find((path) => request.request.url.includes(path));
      request.flush(key ? answers[key] : {});
    }
    await fixture.whenStable();
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).textContent.replace(/\s+/g, ' ');
  }

  it('lists as next exams only the bookings from today on, the nearest first', async () => {
    const shown = await render({ booked: { _embedded: { appeals: [appeal(1, 'physics', 9), appeal(2, 'history', -300), appeal(3, 'algebra', 1), appeal(4, 'logic', 0)] } } });

    expect(shown).not.toContain('history');
    expect(shown).toMatch(/logic.*today.*algebra.*tomorrow.*physics.*in 9 days/);
  });

  it('greets by name', async () => {
    expect(await render({ '/me/account': { firstName: 'Anna' } })).toMatch(/Good \w+, Anna/);
  });
});
