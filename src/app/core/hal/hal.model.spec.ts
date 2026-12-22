import { embedded, hasLink, HalCollection, linkPath, toPage } from './hal.model';

describe('hal.model', () => {
  const appeal = {
    id: 1,
    _links: {
      book: { href: 'http://localhost:8081/api/v1/examination-appeal/1/booking' },
    },
  };

  it('detects links and strips the origin', () => {
    expect(hasLink(appeal, 'book')).toBe(true);
    expect(hasLink(appeal, 'cancel-booking')).toBe(false);
    expect(linkPath(appeal, 'book')).toBe('/api/v1/examination-appeal/1/booking');
    expect(linkPath(appeal, 'cancel-booking')).toBeUndefined();
  });

  it('treats a collection without _embedded as empty', () => {
    const empty: HalCollection<unknown> = { _links: { self: { href: '/x' } } };
    expect(embedded(empty, 'appeals')).toEqual([]);
    expect(toPage(empty, 'appeals').items).toEqual([]);
  });

  it('keeps query parameters of paging links', () => {
    const page = { _links: { next: { href: 'http://h/api/v1/teaching/appeals?filter=ALL&page=1&size=20' } } };
    expect(linkPath(page, 'next')).toBe('/api/v1/teaching/appeals?filter=ALL&page=1&size=20');
  });

  it('drops the optional variables of a templated link', () => {
    const resource = {
      _links: {
        booklet: { href: 'http://h/api/v1/examination/booklet{?register}', templated: true },
        next: { href: 'http://h/api/v1/audit-events?page=1&size=25{&actor,action}', templated: true },
      },
    };
    expect(linkPath(resource, 'booklet')).toBe('/api/v1/examination/booklet');
    expect(linkPath(resource, 'next')).toBe('/api/v1/audit-events?page=1&size=25');
  });
});
