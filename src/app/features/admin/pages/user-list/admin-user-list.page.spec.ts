import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ConfirmService } from '../../../../shared/ui/confirm.service';
import { AdminUserListPage } from './admin-user-list.page';

const URL = '/api/v1/students';

function students(number: number, name: string) {
  return {
    _embedded: { students: [{ id: 'u-1', username: 'a@x.test', firstName: name, lastName: 'Rossi', _links: { delete: { href: `http://h${URL}/u-1` } } }] },
    page: { size: 20, totalElements: 21, totalPages: 2, number },
    _links: {
      self: { href: `http://h${URL}?page=${number}&size=20` },
      ...(number === 0 ? { next: { href: `http://h${URL}?page=1&size=20` } } : { prev: { href: `http://h${URL}?page=0&size=20` } }),
    },
  };
}

describe('AdminUserListPage', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ConfirmService, useValue: { confirm: () => Promise.resolve(true) } }],
    });
    const fixture = TestBed.createComponent(AdminUserListPage);
    const http = TestBed.inject(HttpTestingController);
    const page = fixture.nativeElement as HTMLElement;
    const settle = async () => { await fixture.whenStable(); fixture.detectChanges(); };
    fixture.detectChanges();
    http.expectOne((r) => r.url === URL).flush(students(0, 'Anna'));
    await settle();
    const click = (label: string) => {
      [...page.querySelectorAll('button')].find((b) => b.textContent.includes(label))!.click();
      fixture.detectChanges();
    };
    return { fixture, http, page, settle, click };
  }

  it('turns the page by following the next link', async () => {
    const { http, page, settle, click } = await render();
    expect(page.textContent).toContain('Page 1 of 2');

    click('Next');
    http.expectOne(`${URL}?page=1&size=20`).flush(students(1, 'Bruno'));
    await settle();

    expect(page.textContent).toContain('Bruno');
    expect(page.textContent).toContain('Page 2 of 2');
  });

  it('reloads the same page after a removal', async () => {
    const { http, settle, click } = await render();

    click('Remove');
    await settle();
    http.expectOne({ method: 'DELETE', url: `${URL}/u-1` }).flush(null);
    await vi.waitFor(() => { TestBed.tick(); http.expectOne(`${URL}?page=0&size=20`).flush(students(0, 'Anna')); });
    http.verify();
  });

  it('links to the account by its id', async () => {
    const { page } = await render();
    expect(page.querySelector('a[href="/user_admin/accounts/u-1"]')).not.toBeNull();
  });

  // an interpolated aria-label marked for translation must be written ariaLabel: Angular's i18n
  // sets it as a DOM property, and `aria-label` is not one
  it('names whose profile each action is about', async () => {
    const { page } = await render();
    expect([...page.querySelectorAll('td [aria-label]')].map((e) => e.getAttribute('aria-label')))
      .toContain('Remove profile of Anna Rossi');
  });
});
