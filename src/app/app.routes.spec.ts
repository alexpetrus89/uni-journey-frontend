import { routes } from './app.routes';

describe('routes', () => {
  it('guarded routes check again on a navigation to the same URL (SessionSync)', () => {
    const guarded = routes.filter((route) => route.canActivate);

    expect(guarded.length).toBeGreaterThan(0);
    expect(guarded.filter((route) => route.runGuardsAndResolvers !== 'always').map((route) => route.path)).toEqual([]);
  });
});
