import { useStore } from './store';
import type { BackgroundId, HighlightId } from './types';

/** Dark backgrounds the user can pick in Settings. Each one sets the page and the card shades. */
export const BACKGROUNDS: Record<BackgroundId, { label: string; bg: string; surface: string; surface2: string; line: string; muted: string }> = {
  black: { label: 'Black', bg: '#0E1013', surface: '#171A1F', surface2: '#22262D', line: '#2B3038', muted: '#8C94A3' },
  slate: { label: 'Slate', bg: '#1A1E24', surface: '#242931', surface2: '#2F353F', line: '#3A414C', muted: '#9AA3B1' },
  midnight: { label: 'Midnight', bg: '#0A1120', surface: '#121B2F', surface2: '#1C2741', line: '#27334F', muted: '#8E9BB8' },
  graphite: { label: 'Graphite', bg: '#151311', surface: '#201D1A', surface2: '#2C2824', line: '#38332E', muted: '#A0978D' },
};

/** Highlight colors. `on` is the text/icon color drawn on top of the highlight. */
export const HIGHLIGHTS: Record<HighlightId, { label: string; accent: string; on: string }> = {
  blue: { label: 'Blue', accent: '#3D8BFF', on: '#FFFFFF' },
  violet: { label: 'Violet', accent: '#9277FF', on: '#FFFFFF' },
  amber: { label: 'Amber', accent: '#F5A524', on: '#1F1405' },
  pink: { label: 'Pink', accent: '#F2609F', on: '#FFFFFF' },
  cyan: { label: 'Cyan', accent: '#22C3E6', on: '#04161C' },
};

export const BACKGROUND_IDS = Object.keys(BACKGROUNDS) as BackgroundId[];
export const HIGHLIGHT_IDS = Object.keys(HIGHLIGHTS) as HighlightId[];

/** Mixes two #RRGGBB colors; t = share of `b`. */
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((x, i) => Math.round(x + (pb[i] - x) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function buildColors(background: BackgroundId = 'black', highlight: HighlightId = 'blue') {
  const b = BACKGROUNDS[background] ?? BACKGROUNDS.black;
  const h = HIGHLIGHTS[highlight] ?? HIGHLIGHTS.blue;
  return {
    bg: b.bg,
    surface: b.surface,
    surface2: b.surface2,
    line: b.line,
    text: '#EEF1F5',
    muted: b.muted,
    accent: h.accent,
    accentSoft: mix(b.bg, h.accent, 0.2),
    onAccent: h.on,
    // "Set done" green: fixed on purpose, it means something.
    good: '#34C77B',
    goodSoft: '#123524',
    onGood: '#FFFFFF',
    gold: '#F2C14E',
    danger: '#FF5A5F',
  };
}

export type Colors = ReturnType<typeof buildColors>;

const cache = new Map<string, Colors>();

export function useColors(): Colors {
  const { data } = useStore();
  const bg = data.theme?.background ?? 'black';
  const hl = data.theme?.highlight ?? 'blue';
  const key = bg + '/' + hl;
  let colors = cache.get(key);
  if (!colors) {
    colors = buildColors(bg, hl);
    cache.set(key, colors);
  }
  return colors;
}

/** The app is always dark; the background choice picks which dark. */
export function useIsDark() {
  return true;
}

/** Muscle group -> a steady color for the exercise badge. */
export const MUSCLE_COLORS: Record<string, string> = {
  Chest: '#E5646E',
  Back: '#4C9AFF',
  Legs: '#9B7BEA',
  Shoulders: '#F0A34A',
  Arms: '#3FBFA6',
  Core: '#E7C14B',
  Cardio: '#F06BA8',
  'Full body': '#7FA36B',
  Other: '#8C94A3',
};
