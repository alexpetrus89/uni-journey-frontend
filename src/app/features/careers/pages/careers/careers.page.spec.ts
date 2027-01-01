import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CatalogService } from '../../../catalog/services/catalog.service';
import { CareersService } from '../../services/careers.service';
import { ExternalDegreeService } from '../../services/external-degree.service';
import { CareersPage } from './careers.page';

const career = (register: string, name: string, graduationClass: string, current: boolean) => ({
  careerId: register, register, current, status: 'GRADUATED',
  degreeCourse: { id: name, name, graduationClass, duration: graduationClass === 'MASTER' ? 2 : 3 },
  enrolledOn: '2021-09-13', graduatedOn: '2024-10-15', finalGrade: 104, finalHonors: false,
  earnedCfu: 180, totalCfu: 180, _links: {},
});
const CATALOG = [
  { name: 'INGEGNERIA INFORMATICA MAGISTRALE', graduationClass: 'MASTER', duration: 2 },
  { name: 'INGEGNERIA CIVILE MAGISTRALE', graduationClass: 'MASTER', duration: 2 },
];

describe('CareersPage', () => {
  async function render(items: unknown[]) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ExternalDegreeService, useValue: { mine: () => of({ declaration: null }) } },
        { provide: CatalogService, useValue: { getCatalog: () => of(CATALOG) } },
        { provide: CareersService, useValue: { mine: () => of({ items, _links: { enroll: { href: '/api/v1/student/careers' } } }) } },
      ],
    });
    const fixture = TestBed.createComponent(CareersPage);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    return { title: page.querySelector('#enroll-title')!.textContent, masters: [...page.querySelectorAll('#degreeCourseName option')].map((o) => o.textContent) };
  }

  it('offers a master as the next step after the bachelor', async () => {
    const { title, masters } = await render([career('100014', 'INGEGNERIA INFORMATICA', 'BACHELOR', true)]);

    expect(title).toContain('Continue with a master degree');
    expect(masters.length).toBe(3);
  });

  it('offers another master, not the one completed, to who already holds two degrees', async () => {
    const { title, masters } = await render([
      career('100015', 'INGEGNERIA INFORMATICA MAGISTRALE', 'MASTER', true),
      career('100014', 'INGEGNERIA INFORMATICA', 'BACHELOR', false),
    ]);

    expect(title).toContain('Start another master degree');
    expect(masters.slice(1)).toEqual(['INGEGNERIA CIVILE MAGISTRALE']);
  });

  it('offers again a master left for another one', async () => {
    const { masters } = await render([
      career('100016', 'INGEGNERIA CIVILE MAGISTRALE', 'MASTER', true),
      { ...career('100015', 'INGEGNERIA INFORMATICA MAGISTRALE', 'MASTER', false), status: 'TRANSFERRED', transferredOn: '2023-02-01', graduatedOn: null, finalGrade: null },
      career('100014', 'INGEGNERIA INFORMATICA', 'BACHELOR', false),
    ]);

    expect(masters.slice(1)).toEqual(['INGEGNERIA INFORMATICA MAGISTRALE']);
  });
});
