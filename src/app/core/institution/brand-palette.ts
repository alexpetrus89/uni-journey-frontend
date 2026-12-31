import { DEFAULT_INSTITUTION } from './institution.model';

/** WCAG 2.2, success criterion 1.4.3 (level AA): the least contrast between normal text and what is behind it. */
export const AA_TEXT = 4.5;

const WHITE = '#ffffff';
const BLACK = '#000000';
/** From _tokens.scss: what stays the same whatever the university. */
const LIGHT_BG = '#f4f6f5';
const DARK_BG = '#0f1a1c';
const DARK_SURFACE = '#16252a';

/** Opacity of the sidebar's titles (app-shell.component.scss). */
export const FADED = 0.7;

export type Palette = Readonly<Record<string, string>>;

export function isColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

/** (L1 + 0.05) / (L2 + 0.05), with the relative luminance of the two colours: from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The tokens that follow the colour of the university, for the two themes. One colour is chosen, the others are made from
 * it: lighter or darker until the text can be read, so that no choice of the administrator can spoil a page.
 */
export function brandPalette(color: string): { readonly light: Palette; readonly dark: Palette } {
  const soft = mix(color, WHITE, 0.88);
  const primary = until(color, BLACK, (c) => contrast(c, soft) >= AA_TEXT && contrast(c, LIGHT_BG) >= AA_TEXT);
  // the titles of the sidebar are its text at 70%: the hardest to read there
  const deep = until(mix(primary, BLACK, 0.2), BLACK, (c) => contrast(mix(c, sidebarInk(c), FADED), c) >= AA_TEXT);

  const darkPrimary = until(color, WHITE, (c) => contrast(c, DARK_SURFACE) >= 6.5);
  const darkSoft = mix(darkPrimary, DARK_SURFACE, 0.8);

  return {
    light: {
      '--color-primary': primary,
      '--color-primary-strong': mix(primary, BLACK, 0.25),
      '--color-primary-soft': soft,
      '--color-sidebar': deep,
      '--color-sidebar-ink': sidebarInk(deep),
      '--color-sidebar-active': mix(deep, WHITE, 0.12),
      '--color-hero': deep,
      '--color-hero-muted': mix(deep, WHITE, 0.7),
    },
    dark: {
      '--color-primary': darkPrimary,
      '--color-primary-strong': mix(darkPrimary, WHITE, 0.25),
      '--color-primary-soft': darkSoft,
      '--color-on-primary': mix(darkPrimary, BLACK, 0.88),
      '--color-sidebar': DARK_BG,
      '--color-sidebar-ink': mix(darkPrimary, WHITE, 0.6),
      '--color-sidebar-active': darkSoft,
      '--color-hero': mix(darkPrimary, DARK_BG, 0.82),
      '--color-hero-muted': mix(darkPrimary, WHITE, 0.4),
    },
  };
}

/** The rules to put after the stylesheet; none for the colour the stylesheet is drawn with. */
export function brandStyles(color: string): string {
  if (!isColor(color) || color.toLowerCase() === DEFAULT_INSTITUTION.color) return '';
  const rule = (selector: string, palette: Palette) =>
    `${selector}{${Object.entries(palette).map(([token, value]) => `${token}:${value}`).join(';')}}`;
  const { light, dark } = brandPalette(color);
  return rule(':root', light) + rule(':root.dark', dark);
}

function sidebarInk(sidebar: string): string {
  return mix(sidebar, WHITE, 0.85);
}

/** Moves a colour towards another in small steps, until it is good enough. */
function until(color: string, target: string, good: (color: string) => boolean): string {
  for (let step = 0; step < 50; step++) {
    const candidate = mix(color, target, step / 50);
    if (good(candidate)) return candidate;
  }
  return target;
}

/** `amount` of the second colour (0 to 1) into the first. */
export function mix(a: string, b: string, amount: number): string {
  const [from, to] = [channels(a), channels(b)];
  return '#' + from.map((value, i) => Math.round(value + (to[i] - value) * amount).toString(16).padStart(2, '0')).join('');
}

function channels(color: string): readonly number[] {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
}

/** The light a colour gives off, from 0 (black) to 1 (white): the channels without the gamma of sRGB, weighed as the eye does. */
function luminance(color: string): number {
  const [r, g, b] = channels(color).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
