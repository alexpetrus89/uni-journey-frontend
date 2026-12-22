import { Injector, resource, ResourceRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { serverFailed, valueOf } from './resource';

describe('resource helpers', () => {
  async function settled<T>(loader: () => Promise<T>): Promise<ResourceRef<T | undefined>> {
    const ref = resource({ loader, injector: TestBed.inject(Injector) });
    TestBed.tick();
    await vi.waitFor(() => expect(ref.isLoading()).toBe(false));
    return ref;
  }

  it('valueOf gives the loaded value', async () => {
    expect(valueOf(await settled(async () => 7))).toBe(7);
  });

  it('valueOf gives undefined on error, where value() throws', async () => {
    const failed = await settled(() => Promise.reject({ status: 500 }));

    expect(() => failed.value()).toThrow();
    expect(valueOf(failed)).toBeUndefined();
  });

  it.each([[0, true], [500, true], [503, true], [403, false], [404, false]])('serverFailed on status %i is %s', async (status, expected) => {
    expect(serverFailed(await settled(() => Promise.reject({ status })))).toBe(expected);
  });

  it('serverFailed is false for a loaded resource and for an error without status', async () => {
    expect(serverFailed(await settled(async () => 7))).toBe(false);
    expect(serverFailed(await settled(() => Promise.reject(new Error('no link'))))).toBe(false);
  });
});
