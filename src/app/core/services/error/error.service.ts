import { Injectable, signal } from '@angular/core';

/** A button on the global error banner, e.g. "Reload" for a concurrent modification. */
export interface ErrorAction {
  readonly label: string;
  readonly run: () => void;
}

/**
 * The global error banner of the shell. One message at a time; it is cleared when the user
 * closes it or starts a navigation to another page (an old error would otherwise stay on top of
 * a page it has nothing to do with).
 */
@Injectable({ providedIn: 'root' })
export class ErrorService {

  readonly currentError = signal<string | null>(null);
  readonly currentAction = signal<ErrorAction | null>(null);

  set(message: string, action: ErrorAction | null = null): void {
    this.currentError.set(message);
    this.currentAction.set(action);
  }

  clear(): void {
    this.currentError.set(null);
    this.currentAction.set(null);
  }

}
