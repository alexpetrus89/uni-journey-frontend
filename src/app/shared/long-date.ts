import { formatDate } from '@angular/common';
import { inject, LOCALE_ID } from '@angular/core';

/** Writes an ISO date (yyyy-MM-dd) as the page's language does, for messages built in code. */
export function longDateFormatter(): (isoDate: string) => string {
  const locale = inject(LOCALE_ID);
  return (isoDate) => formatDate(isoDate, 'longDate', locale);
}
