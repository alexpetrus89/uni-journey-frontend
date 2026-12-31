import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { DegreeDutiesComponent } from './degree-duties.component';

const URL = '/api/v1/professor-duties';
const PROFESSORS = [
  { professorCode: 'PROF0001', firstName: 'Mario', lastName: 'Rossi', username: 'm@x.test' },
  { professorCode: 'PROF0002', firstName: 'Anna', lastName: 'Bianchi', username: 'a@x.test' },
];

function duties(...codes: string[]) {
  const path = `http://h${URL}/d-1/CURRICULA/professors`;
  return { _embedded: { duties: [
    { duty: 'CURRICULA', professors: PROFESSORS.filter((p) => codes.includes(p.professorCode)).map((p) => ({ ...p, _links: { withdraw: { href: `${path}/${p.professorCode}` } } })),
      _links: { entrust: { href: path } } },
    { duty: 'DEGREE_CHANGES', professors: [], _links: { entrust: { href: `http://h${URL}/d-1/DEGREE_CHANGES/professors` } } },
    { duty: 'CREDIT_RECOGNITIONS', professors: [], _links: {} },
    { duty: 'A_DUTY_OF_A_LATER_VERSION', professors: [], _links: {} },
  ] } };
}

describe('DegreeDutiesComponent', () => {
  it('entrusts the curricula to a professor and takes them back', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const fixture = TestBed.createComponent(DegreeDutiesComponent);
    fixture.componentRef.setInput('degreeCourse', 'INGEGNERIA');
    fixture.componentRef.setInput('professors', PROFESSORS);
    const http = TestBed.inject(HttpTestingController);
    const host = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne((r) => r.url === URL && r.params.get('degreeCourse') === 'INGEGNERIA').flush(duties());
    await settle();

    expect([...host.querySelectorAll('h3')].map((title) => title.textContent)).toEqual(['Curricula', 'Changes of degree course', 'Credits already earned']);
    // from here on the first duty
    const page = host.querySelector('section section')!;
    expect(page.textContent).toContain('Nobody holds this duty yet.');

    const select = page.querySelector('select')!;
    select.value = 'PROF0002';
    select.dispatchEvent(new Event('change'));
    await settle();
    page.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    const entrust = http.expectOne({ method: 'POST', url: `${URL}/d-1/CURRICULA/professors` });
    expect(entrust.request.body).toEqual({ professorCode: 'PROF0002' });
    entrust.flush(duties('PROF0002'));
    await settle();
    expect(page.querySelector('.list')!.textContent).toContain('Anna Bianchi');
    expect([...page.querySelectorAll('option')].map((o) => o.value)).toEqual(['', 'PROF0001']);

    page.querySelector<HTMLButtonElement>('.list button')!.click();
    http.expectOne({ method: 'DELETE', url: `${URL}/d-1/CURRICULA/professors/PROF0002` }).flush(duties());
    await settle();
    expect(page.textContent).toContain('Nobody holds this duty yet.');
  });
});
