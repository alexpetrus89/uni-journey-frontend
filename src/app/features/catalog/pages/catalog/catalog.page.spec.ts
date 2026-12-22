import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';

import { CatalogService } from '../../services/catalog.service';
import { CatalogPage } from './catalog.page';

const COURSES = [
  { name: 'INGEGNERIA CIVILE MAGISTRALE', graduationClass: 'MASTER', duration: 2 },
  { name: 'INGEGNERIA CIVILE', graduationClass: 'BACHELOR', duration: 3 },
  { name: 'INGEGNERIA AEROSPAZIALE', graduationClass: 'BACHELOR', duration: 3 },
];

describe('CatalogPage', () => {
  async function render(catalog: Observable<unknown> = of(COURSES)) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: CatalogService, useValue: { getCatalog: () => catalog } }],
    });
    const fixture = TestBed.createComponent(CatalogPage);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  const names = (page: HTMLElement) => [...page.querySelectorAll('.list .name')].map((n) => n.textContent);

  it('groups the courses by level, in alphabetical order', async () => {
    const { page } = await render();

    expect([...page.querySelectorAll('.panel h2')].map((h) => h.textContent)).toEqual(['Bachelor degrees', 'Master degrees']);
    expect(names(page)).toEqual(['Ingegneria aerospaziale', 'Ingegneria civile', 'Ingegneria civile magistrale']);
  });

  it('searches by name or level and keeps the totals', async () => {
    const { fixture, page } = await render();
    const search = page.querySelector<HTMLInputElement>('#search')!;

    search.value = 'master';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(names(page)).toEqual(['Ingegneria civile magistrale']);
    expect(page.querySelector('.main-number dd')!.textContent).toBe('3');

    search.value = 'medicine';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(page.textContent).toContain('No degree course matches');
  });

  it('says so when the catalog cannot be loaded', async () => {
    const { page } = await render(throwError(() => ({ status: 500 })));

    expect(page.textContent).toContain("The catalog couldn't be loaded");
  });
});
