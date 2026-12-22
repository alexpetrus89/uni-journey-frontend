import { computed, inject, Signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { greeting } from '../../shared/greeting';
import { valueOf } from '../../shared/resource';
import { MyAccountService } from './services/my-account.service';

/**
 * "Good morning, Anna": the title of the role homes (call it in an injection context). The name
 * arrives after the page: until then, or without it, the greeting stands alone.
 */
export function greetingByName(): Signal<string> {
  const accounts = inject(MyAccountService);
  const account = rxResource({ stream: () => accounts.get() });
  const hello = greeting();
  return computed(() => {
    const name = valueOf(account)?.firstName;
    return name ? `${hello}, ${name}` : hello;
  });
}
