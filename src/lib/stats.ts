import { clock, distToDisplay, minutes, num, speedLabel, toDisplay } from './format';
import type { DistanceUnit, ExerciseKind, PersonalRecord, SetEntry, Unit, Workout } from './types';

/** Estimated one-rep max (Epley). */
export function oneRepMax(weightKg: number, reps: number) {
  if (!weightKg || !reps) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

export function setVolume(s: SetEntry) {
  return (s.weight ?? 0) * (s.reps ?? 0);
}

export function workoutVolume(w: Pick<Workout, 'exercises'>) {
  return w.exercises.reduce((acc, e) => acc + e.sets.reduce((a, s) => a + setVolume(s), 0), 0);
}

export function workoutSetCount(w: Pick<Workout, 'exercises'>) {
  return w.exercises.reduce((acc, e) => acc + e.sets.length, 0);
}

function avgSpeed(sets: SetEntry[]) {
  const time = sets.reduce((a, s) => a + (s.distance ? (s.seconds ?? 0) : 0), 0);
  const dist = sets.reduce((a, s) => a + (s.seconds ? (s.distance ?? 0) : 0), 0);
  if (time > 0 && dist > 0) return dist / (time / 3600);
  const speeds = sets.map((s) => s.speed ?? 0).filter((v) => v > 0);
  return speeds.length ? speeds.reduce((a, v) => a + v, 0) / speeds.length : 0;
}

export type SessionPoint = {
  workoutId: string;
  date: number;
  sets: SetEntry[];
  heaviest: number; // kg
  oneRepMax: number; // kg
  volume: number; // kg
  bestReps: number;
  totalReps: number;
  longest: number; // seconds
  totalTime: number; // seconds
  distance: number; // km
  avgSpeed: number; // km/h
};

/** One point per workout that included the exercise, oldest first. */
export function exerciseHistory(workouts: Workout[], exerciseId: string): SessionPoint[] {
  const points: SessionPoint[] = [];
  for (const w of workouts) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    if (!sets.length) continue;
    points.push({
      workoutId: w.id,
      date: w.startedAt,
      sets,
      heaviest: Math.max(0, ...sets.map((s) => s.weight ?? 0)),
      oneRepMax: Math.max(0, ...sets.map((s) => oneRepMax(s.weight ?? 0, s.reps ?? 0))),
      volume: sets.reduce((a, s) => a + setVolume(s), 0),
      bestReps: Math.max(0, ...sets.map((s) => s.reps ?? 0)),
      totalReps: sets.reduce((a, s) => a + (s.reps ?? 0), 0),
      longest: Math.max(0, ...sets.map((s) => s.seconds ?? 0)),
      totalTime: sets.reduce((a, s) => a + (s.seconds ?? 0), 0),
      distance: sets.reduce((a, s) => a + (s.distance ?? 0), 0),
      avgSpeed: avgSpeed(sets),
    });
  }
  return points.sort((a, b) => a.date - b.date);
}

export type Metric = {
  key: keyof Pick<
    SessionPoint,
    'heaviest' | 'oneRepMax' | 'volume' | 'bestReps' | 'totalReps' | 'longest' | 'totalTime' | 'distance' | 'avgSpeed'
  >;
  label: string;
  isWeight: boolean;
  isTime: boolean;
  isDistance?: boolean;
  isSpeed?: boolean;
  isMinutes?: boolean;
};

export function metricsFor(kind: ExerciseKind): Metric[] {
  if (kind === 'weight_reps')
    return [
      { key: 'oneRepMax', label: 'Est. 1RM', isWeight: true, isTime: false },
      { key: 'heaviest', label: 'Heaviest', isWeight: true, isTime: false },
      { key: 'volume', label: 'Volume', isWeight: true, isTime: false },
      { key: 'bestReps', label: 'Best reps', isWeight: false, isTime: false },
    ];
  if (kind === 'reps')
    return [
      { key: 'bestReps', label: 'Best set', isWeight: false, isTime: false },
      { key: 'totalReps', label: 'Total reps', isWeight: false, isTime: false },
    ];
  if (kind === 'cardio')
    return [
      { key: 'totalTime', label: 'Duration', isWeight: false, isTime: true, isMinutes: true },
      { key: 'distance', label: 'Distance', isWeight: false, isTime: false, isDistance: true },
      { key: 'avgSpeed', label: 'Avg speed', isWeight: false, isTime: false, isSpeed: true },
    ];
  return [
    { key: 'longest', label: 'Longest set', isWeight: false, isTime: true },
    { key: 'totalTime', label: 'Total time', isWeight: false, isTime: true },
  ];
}

export function formatMetric(m: Metric, value: number, unit: Unit, du: DistanceUnit = 'km') {
  if (m.isMinutes) return minutes(value);
  if (m.isTime) return clock(value);
  if (m.isDistance) return `${num(distToDisplay(value, du))} ${du}`;
  if (m.isSpeed) return `${num(distToDisplay(value, du))} ${speedLabel(du)}`;
  if (m.isWeight) return `${num(toDisplay(value, unit))} ${unit}`;
  return `${Math.round(value)}`;
}

/** Records broken in `workout`, compared with everything logged before it. */
export function findRecords(
  workout: Workout,
  previous: Workout[],
  kindOf: (id: string) => ExerciseKind,
  unitOf: (id: string) => Unit,
  du: DistanceUnit = 'km',
): PersonalRecord[] {
  const records: PersonalRecord[] = [];
  const before = previous.filter((w) => w.startedAt < workout.startedAt && w.id !== workout.id);
  for (const ex of workout.exercises) {
    const past = exerciseHistory(before, ex.exerciseId);
    if (!past.length) continue; // first time is a baseline, not a record
    const [now] = exerciseHistory([workout], ex.exerciseId);
    if (!now) continue;
    const kind = kindOf(ex.exerciseId);
    const unit = unitOf(ex.exerciseId);
    const best = (k: Metric['key']) => Math.max(...past.map((p) => p[k]));
    const check = (m: Metric) => {
      if (now[m.key] > best(m.key) + 1e-6)
        records.push({ exerciseId: ex.exerciseId, label: m.label, value: formatMetric(m, now[m.key], unit, du) });
    };
    const ms = metricsFor(kind);
    if (kind === 'weight_reps') {
      check(ms[1]); // heaviest
      check(ms[0]); // est 1RM
    } else if (kind === 'cardio') {
      check(ms[0]); // longest duration
      check(ms[1]); // longest distance
    } else {
      check(ms[0]);
    }
  }
  return records;
}

/** Monday 00:00 of the week containing ts. */
export function weekStart(ts: number) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return d.getTime();
}

export function weeklyTotals(workouts: Workout[], weeks: number, now = Date.now()) {
  const thisWeek = weekStart(now);
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(thisWeek);
    d.setDate(d.getDate() - 7 * (weeks - 1 - i));
    return { start: d.getTime(), workouts: 0, volume: 0, seconds: 0 };
  });
  for (const w of workouts) {
    const ws = weekStart(w.startedAt);
    const b = buckets.find((x) => x.start === ws);
    if (!b) continue;
    b.workouts += 1;
    b.volume += workoutVolume(w);
    b.seconds += (w.endedAt - w.startedAt) / 1000;
  }
  return buckets;
}
