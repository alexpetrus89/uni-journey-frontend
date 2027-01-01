/**
 * Minimal HAL (application/hal+json) support.
 *
 * The backend adds a link to a resource only when the action is allowed for the current user
 * right now: the UI shows a button if and only if the link is there, and never re-implements
 * the business rules (dates, ownership, states...). Relation names and their HTTP methods are
 * listed in {@link Rels} and mirror common/web/hateoas/Rels on the backend.
 */
export interface HalLink {
  readonly href: string;
  readonly templated?: boolean;
}

export type HalLinks = Readonly<Record<string, HalLink | readonly HalLink[] | undefined>>;

export interface HalResource {
  readonly _links?: HalLinks;
}

export interface PageMetadata {
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
  readonly number: number;
}

export interface HalCollection<T> extends HalResource {
  readonly _embedded?: Readonly<Record<string, readonly T[]>>;
  readonly page?: PageMetadata;
}

/** A page of items plus the navigation links of the collection. */
export interface HalPage<T> {
  readonly items: readonly T[];
  readonly page: PageMetadata;
  readonly links: HalLinks;
}

export const Rels = {
  SELF: 'self',
  BOOK: 'book',                     // POST
  CANCEL_BOOKING: 'cancel-booking', // DELETE
  DELETE: 'delete',                 // DELETE
  OUTCOMES: 'outcomes',             // GET
  RECORD: 'record',                 // PUT
  ACCEPT: 'accept',                 // POST
  RESOLVE: 'resolve',               // POST
  BOOKLET: 'booklet',               // GET
  REPLACE: 'replace',               // GET (swap candidates)
  SWAP: 'swap',                     // PUT
  CHOOSE: 'choose',                 // GET (from an elective slot), PUT (from a course that can fill it)
  CREATE_APPEAL: 'create-appeal',   // POST
  CAREERS: 'careers',               // GET
  ENROLL: 'enroll',                 // POST
  GRADUATE: 'graduate',             // POST
  REQUEST_CHANGE: 'request-change',     // POST (student, a new request to change degree course)
  EDIT: 'edit',                         // PUT (a draft, the profile of the university, a notice, a degree declared)
  SUBMIT: 'submit',                     // POST (a draft)
  ATTACH: 'attach',                     // POST, multipart, part `file` (a draft)
  WITHDRAW_REQUEST: 'withdraw-request', // POST (student, a request already submitted)
  CONFIRM: 'confirm',                   // POST (student, moves to the new degree course)
  APPROVE: 'approve',                   // POST (a request to change degree course, a degree declared)
  REJECT: 'reject',                     // POST (the same, body {reasons})
  UPDATE_PERMISSIONS: 'update-permissions', // PUT (super admin, another admin's panels)
  RESET_SECOND_FACTOR: 'reset-second-factor', // DELETE (super admin, another admin's second factor)
  ASSIGN_PROFESSOR: 'assign-professor',     // PUT (admin, a course or one of its modules)
  ADD_PREREQUISITE: 'add-prerequisite',     // PUT (admin, a candidate)
  REMOVE_PREREQUISITE: 'remove-prerequisite', // DELETE (admin)
  UNASSIGN_PROFESSOR: 'unassign-professor', // DELETE (admin, only when there is a professor)
  ENTRUST: 'entrust',               // POST (admin, a duty of a degree course)
  WITHDRAW: 'withdraw',             // DELETE (admin, a professor who holds the duty)
  CREATE_DRAFT: 'create-draft',     // POST (professor, a new curriculum)
  REVISE: 'revise',                 // POST (the draft that changes a published curriculum)
  DRAFT: 'draft',                   // GET
  SAVE: 'save',                     // PUT
  PUBLISH: 'publish',               // POST (only when every rule is respected)
  RETIRE: 'retire',                 // PUT (absent on the last curriculum offered)
  OFFER: 'offer',                   // DELETE (ends the withdrawal)
  CHANGE_LOGO: 'change-logo',       // PUT, the body is the image (admin)
  REMOVE_LOGO: 'remove-logo',       // DELETE (admin, only when there is one)
  ADD_NOTICE: 'add-notice',         // POST (admin)
  ADD_REGULATION: 'add-regulation', // POST (admin)
  FIRST: 'first',
  PREV: 'prev',
  NEXT: 'next',
  LAST: 'last',
} as const;

export type Rel = (typeof Rels)[keyof typeof Rels];

export function link(resource: HalResource | null | undefined, rel: string): HalLink | undefined {
  const value = resource?._links?.[rel];
  return Array.isArray(value) ? value[0] : (value as HalLink | undefined);
}

export function hasLink(resource: HalResource | null | undefined, rel: string): boolean {
  return link(resource, rel) !== undefined;
}

/**
 * Path + query of a link. The backend builds absolute URLs from the request it received; using
 * only the path keeps calls on the same origin, so they go through the dev proxy / nginx and keep
 * the session and XSRF cookies.
 */
export function linkPath(resource: HalResource | null | undefined, rel: string): string | undefined {
  const target = link(resource, rel);
  if (!target) return undefined;
  // RFC 6570: a templated link leaves its optional variables ({?lang}, {&page,size}) to the client;
  // the ones not given expand to nothing
  const href = target.templated ? target.href.replace(/\{[^}]*\}/g, '') : target.href;
  const url = new URL(href, globalThis.location?.origin ?? 'http://localhost');
  return url.pathname + url.search;
}

/** Items of a HAL collection; an empty collection has no _embedded at all. */
export function embedded<T>(collection: HalCollection<T> | null | undefined, rel: string): readonly T[] {
  return collection?._embedded?.[rel] ?? [];
}

export function toPage<T>(collection: HalCollection<T>, rel: string): HalPage<T> {
  const items = embedded(collection, rel);
  return {
    items,
    page: collection.page ?? { size: items.length, totalElements: items.length, totalPages: 1, number: 0 },
    links: collection._links ?? {},
  };
}
