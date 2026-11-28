import type { DistanceUnit, ExerciseKind, SetEntry, Unit } from './types';

export const KG_PER_LB = 0.45359237;

export function toDisplay(kg: number, unit: Unit) {
  return unit === 'lbs' ? kg / KG_PER_LB : kg;
}

export function fromDisplay(value: number, unit: Unit) {
  return unit === 'lbs' ? value * KG_PER_LB : value;
}

/** Rounds to one decimal and drops a trailing ".0". */
export const KM_PER_MI = 1.609344;

/** km (or km/h) -> km or mi (or mph) */
export function distToDisplay(km: number, du: DistanceUnit) {
  return du === 'mi' ? km / KM_PER_MI : km;
}

export function distFromDisplay(v: number, du: DistanceUnit) {
  return du === 'mi' ? v * KM_PER_MI : v;
}

export function speedLabel(du: DistanceUnit) {
  return du === 'mi' ? 'mph' : 'km/h';
}

/** 1800 -> "30 min", 5430 -> "1h 30m" */
export function minutes(totalSeconds: number) {
  const m = Math.round(totalSeconds / 60);
  if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${m} min`;
}

export function num(n: number) {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

export function weight(kg: number | null | undefined, unit: Unit) {
  if (kg == null) return '';
  return num(toDisplay(kg, unit));
}

export function bigNumber(n: number) {
  return Math.round(n).toLocaleString('en-US');
}

/** 75 -> "1:15", 3725 -> "1:02:05" */
export function clock(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? h + ':' : ''}${mm}:${String(sec).padStart(2, '0')}`;
}

/** 3725 -> "1h 2m", 95 -> "1m 35s" */
export function duration(totalSeconds: number) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  if (m >= 10) return `${m}m`;
  if (m) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

/** "1:30" or "90" -> 90 */
export function parseClock(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  if (t.includes(':')) {
    const parts = t.split(':').map((p) => parseInt(p, 10));
    if (parts.some((p) => Number.isNaN(p))) return null;
    return parts.reduce((acc, p) => acc * 60 + p, 0);
  }
  const n = parseInt(t, 10);
  return Number.isNaN(n) ? null : n;
}

export function parseNumber(text: string): number | null {
  const n = parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function setLabel(kind: ExerciseKind, s: SetEntry, unit: Unit, du: DistanceUnit = 'km') {
  if (kind === 'cardio') {
    const parts: string[] = [];
    if (s.seconds) parts.push(minutes(s.seconds));
    if (s.distance) parts.push(`${num(distToDisplay(s.distance, du))} ${du}`);
    if (s.speed) parts.push(`${num(distToDisplay(s.speed, du))} ${speedLabel(du)}`);
    if (s.incline) parts.push(`${num(s.incline)}% incline`);
    return parts.length ? parts.join(' · ') : '–';
  }
  if (kind === 'time') return s.seconds != null ? clock(s.seconds) : '–';
  if (kind === 'reps') return s.reps != null ? `${s.reps} reps` : '–';
  if (s.weight == null && s.reps == null) return '–';
  return `${weight(s.weight ?? 0, unit)} ${unit} × ${s.reps ?? 0}`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dayLabel(ts: number) {
  const d = new Date(ts);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function shortDate(ts: number) {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function monthLabel(ts: number) {
  const d = new Date(ts);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function timeOfDay(ts: number) {
  const d = new Date(ts);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
