import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { HalClient } from '../../../core/hal/hal-client.service';
import { HalCollection } from '../../../core/hal/hal.model';
import { BlockedIp, BlockedIpRels } from '../models/blocked-ip.model';

/** /api/v1/auth/blocked-ips: IPs blocked by failed sign-ins (admin). */
@Injectable({ providedIn: 'root' })
export class BlockedIpsService {
  private readonly http = inject(HttpClient);
  private readonly hal = inject(HalClient);

  /** The IPs blocked now, the ones whose block ends last first. */
  list(): Observable<readonly BlockedIp[]> {
    return this.http
      .get<HalCollection<BlockedIp>>(API.auth.blockedIps)
      .pipe(map((c) => c._embedded?.['blockedIps'] ?? []));
  }

  /** POST unblock: lifts the block and clears the failure count. 404 if it already expired. */
  unblock(item: BlockedIp): Observable<void> {
    return this.hal.follow<void>(item, BlockedIpRels.UNBLOCK, 'POST');
  }
}
