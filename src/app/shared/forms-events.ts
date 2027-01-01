import { ChangeDetectorRef, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { merge } from 'rxjs';

/**
 * A component that shows the errors of a group it receives: the page touches the controls when the form is sent,
 * and a group tells about its own changes only, so each control is followed too.
 */
export function refreshOnEvents(form: FormGroup, changes: ChangeDetectorRef, destroyRef: DestroyRef): void {
  merge(form.events, ...Object.values(form.controls).map((control) => control.events))
    .pipe(takeUntilDestroyed(destroyRef))
    .subscribe(() => changes.markForCheck());
}
