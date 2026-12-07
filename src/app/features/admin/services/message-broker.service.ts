import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API } from '../../../core/config/api-endpoints';
import { MessageBrokerStatus } from '../models/message-broker.model';

@Injectable({ providedIn: 'root' })
export class MessageBrokerService {
  private readonly http = inject(HttpClient);

  status(): Observable<MessageBrokerStatus> {
    return this.http.get<MessageBrokerStatus>(API.system.websocket);
  }
}
