import { AA_TEXT, brandPalette, brandStyles, contrast, FADED, mix } from './brand-palette';

describe('brand palette', () => {
  it('measures the contrast as WCAG does', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#ffffff', '#767676')).toBeCloseTo(4.54, 2);
  });

  // the extremes the backend accepts, and strong hues
  for (const color of ['#000000', '#767676', '#0e5e67', '#7a1f3d', '#d0021b', '#0000ff', '#008000', '#8a5d00', '#ffff00']) {
    it(`can be read with ${color}`, () => {
      const { light, dark } = brandPalette(color);
      const pairs: [string, string][] = [
        ['#ffffff', light['--color-primary']],
        [light['--color-primary'], light['--color-primary-soft']],
        [light['--color-primary'], '#f4f6f5'],
        ['#17242a', light['--color-primary-soft']],
        [light['--color-sidebar-ink'], light['--color-sidebar']],
        [light['--color-sidebar-ink'], light['--color-sidebar-active']],
        [mix(light['--color-sidebar'], light['--color-sidebar-ink'], FADED), light['--color-sidebar']],
        [mix(dark['--color-sidebar'], dark['--color-sidebar-ink'], FADED), dark['--color-sidebar']],
        [light['--color-hero-muted'], light['--color-hero']],
        [dark['--color-on-primary'], dark['--color-primary']],
        [dark['--color-primary'], '#16252a'],
        [dark['--color-primary'], dark['--color-primary-soft']],
        [dark['--color-sidebar-ink'], dark['--color-sidebar-active']],
        [dark['--color-hero-muted'], dark['--color-hero']],
      ];
      for (const [text, behind] of pairs) expect(contrast(text, behind), `${text} on ${behind}`).toBeGreaterThanOrEqual(AA_TEXT);
    });
  }

  it('leaves the drawn palette alone, and writes nothing that is not a colour', () => {
    expect(brandStyles('#0E5E67')).toBe('');
    expect(brandStyles('red;}body{display:none')).toBe('');
    expect(brandStyles('#7a1f3d')).toContain(':root.dark{--color-primary:');
  });
});
