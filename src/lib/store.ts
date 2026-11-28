import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { LIBRARY } from './exercises';
import { newId } from './format';
import { findRecords } from './stats';
import type {
  ActiveExercise,
  ActiveSet,
  ActiveWorkout,
  AppData,
  BackgroundId,
  DistanceUnit,
  Exercise,
  HighlightId,
  Routine,
  SetEntry,
  Unit,
  Workout,
} from './types';

const DATA_KEY = 'setbook.data.v1';
const ACTIVE_KEY = 'setbook.active.v1';

const EMPTY: AppData = { version: 1, unit: 'kg', routines: [], customExercises: [], workouts: [] };

type State = { loaded: boolean; data: AppData; active: ActiveWorkout | null };

let state: State = { loaded: false, data: EMPTY, active: null };
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    AsyncStorage.setItem(DATA_KEY, JSON.stringify(state.data)).catch(() => {});
    if (state.active) AsyncStorage.setItem(ACTIVE_KEY, JSON.stringify(state.active)).catch(() => {});
    else AsyncStorage.removeItem(ACTIVE_KEY).catch(() => {});
  }, 250);
}

function setData(fn: (d: AppData) => AppData) {
  state = { ...state, data: fn(state.data) };
  scheduleSave();
  emit();
}

function setActive(fn: (a: ActiveWorkout) => ActiveWorkout | null) {
  if (!state.active) return;
  state = { ...state, active: fn(state.active) };
  scheduleSave();
  emit();
}

export async function loadStore() {
  try {
    const [raw, rawActive] = await Promise.all([AsyncStorage.getItem(DATA_KEY), AsyncStorage.getItem(ACTIVE_KEY)]);
    const data = raw ? ({ ...EMPTY, ...JSON.parse(raw) } as AppData) : EMPTY;
    let active = rawActive ? (JSON.parse(rawActive) as ActiveWorkout) : null;
    if (active) active = { ...active, exercises: active.exercises.map((e) => ({ ...e, unit: e.unit ?? data.unit })) };
    state = { loaded: true, data, active };
  } catch {
    state = { ...state, loaded: true };
  }
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function getState() {
  return state;
}

// ---------- lookups ----------

const LIB_BY_ID = new Map(LIBRARY.map((e) => [e.id, e]));

export function findExercise(data: AppData, id: string): Exercise {
  return (
    LIB_BY_ID.get(id) ??
    data.customExercises.find((e) => e.id === id) ?? {
      id,
      name: 'Deleted exercise',
      muscle: 'Other',
      equipment: 'Other',
      kind: 'weight_reps',
    }
  );
}

export function allExercises(data: AppData) {
  return [...LIBRARY, ...data.customExercises].sort((a, b) => a.name.localeCompare(b.name));
}

/** Sets from the most recent workout that included this exercise. */
export function previousSets(data: AppData, exerciseId: string): SetEntry[] {
  for (const w of data.workouts) {
    const sets = w.exercises.filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets);
    if (sets.length) return sets;
  }
  return [];
}

/** The unit an exercise was last logged in, or the app default. */
export function preferredUnit(data: AppData, exerciseId: string): Unit {
  for (const w of data.workouts) {
    const e = w.exercises.find((x) => x.exerciseId === exerciseId && x.unit);
    if (e?.unit) return e.unit;
  }
  for (const r of data.routines) {
    const e = r.exercises.find((x) => x.exerciseId === exerciseId && x.unit);
    if (e?.unit) return e.unit;
  }
  return data.unit;
}

// ---------- settings & library ----------

export function setUnit(unit: Unit) {
  setData((d) => ({ ...d, unit }));
}

export function setDistanceUnit(distanceUnit: DistanceUnit) {
  setData((d) => ({ ...d, distanceUnit }));
}

export function setTheme(patch: Partial<{ background: BackgroundId; highlight: HighlightId }>) {
  setData((d) => ({ ...d, theme: { background: 'black', highlight: 'blue', ...d.theme, ...patch } }));
}

export const ALL_PLATES = { lbs: [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25], kg: [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5] };
const DEFAULT_PLATES = { lbs: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };

export function platesFor(data: AppData, unit: Unit): number[] {
  return [...(data.plates?.[unit] ?? DEFAULT_PLATES[unit])].sort((a, b) => b - a);
}

export function togglePlate(unit: Unit, plate: number) {
  setData((d) => {
    const current = d.plates ?? DEFAULT_PLATES;
    const list = current[unit].includes(plate) ? current[unit].filter((p) => p !== plate) : [...current[unit], plate];
    return { ...d, plates: { ...current, [unit]: list } };
  });
}

/** Starting weight in kg (bar or sled) the plate calculator uses for this exercise. */
export function plateBaseKg(data: AppData, exercise: Exercise, unit: Unit): number {
  const saved = data.plateBase?.[exercise.id];
  if (saved != null) return saved;
  if (exercise.loading === 'barbell') return unit === 'lbs' ? 45 * 0.45359237 : 20;
  return 0;
}

export function setPlateBase(exerciseId: string, kg: number) {
  setData((d) => ({ ...d, plateBase: { ...d.plateBase, [exerciseId]: kg } }));
}

export function addCustomExercise(e: Omit<Exercise, 'id' | 'custom'>) {
  const ex: Exercise = { ...e, id: 'custom-' + newId(), custom: true };
  setData((d) => ({ ...d, customExercises: [...d.customExercises, ex] }));
  return ex.id;
}

export function deleteCustomExercise(id: string) {
  setData((d) => ({ ...d, customExercises: d.customExercises.filter((e) => e.id !== id) }));
}

export function isExerciseUsed(data: AppData, id: string) {
  return (
    data.workouts.some((w) => w.exercises.some((e) => e.exerciseId === id)) ||
    data.routines.some((r) => r.exercises.some((e) => e.exerciseId === id))
  );
}

// ---------- routines ----------

export function saveRoutine(r: Routine) {
  setData((d) => {
    const exists = d.routines.some((x) => x.id === r.id);
    return { ...d, routines: exists ? d.routines.map((x) => (x.id === r.id ? r : x)) : [...d.routines, r] };
  });
}

export function deleteRoutine(id: string) {
  setData((d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) }));
}

export function duplicateRoutine(id: string) {
  const r = state.data.routines.find((x) => x.id === id);
  if (!r) return;
  saveRoutine({ ...structuredClone(r), id: newId(), name: `${r.name} (copy)` });
}

export function moveRoutine(id: string, delta: -1 | 1) {
  setData((d) => {
    const list = [...d.routines];
    const i = list.findIndex((r) => r.id === id);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return d;
    [list[i], list[j]] = [list[j], list[i]];
    return { ...d, routines: list };
  });
}

// ---------- active workout ----------

export function defaultRest(kind: Exercise['kind']) {
  return kind === 'cardio' ? 0 : kind === 'time' ? 30 : 90;
}

function toActiveExercise(exerciseId: string, rest: number, note: string, sets: SetEntry[], unit?: Unit): ActiveExercise {
  const prev = previousSets(state.data, exerciseId);
  const base: SetEntry[] = sets.length ? sets : prev.length ? prev : [{ weight: null, reps: null, seconds: null }];
  return {
    key: newId(),
    exerciseId,
    unit: unit ?? preferredUnit(state.data, exerciseId),
    rest,
    note,
    sets: base.map((s) => ({ ...s, done: false })),
  };
}

export function startWorkout(routineId: string | null) {
  const routine = routineId ? state.data.routines.find((r) => r.id === routineId) : undefined;
  const active: ActiveWorkout = {
    id: newId(),
    name: routine?.name ?? 'Workout',
    routineId: routine?.id ?? null,
    startedAt: Date.now(),
    exercises: routine ? routine.exercises.map((e) => toActiveExercise(e.exerciseId, e.rest, e.note, e.sets, e.unit)) : [],
    rest: null,
    setTimer: null,
  };
  state = { ...state, active };
  scheduleSave();
  emit();
}

export function discardWorkout() {
  state = { ...state, active: null };
  scheduleSave();
  emit();
}

const mapEx = (a: ActiveWorkout, key: string, fn: (e: ActiveExercise) => ActiveExercise): ActiveWorkout => ({
  ...a,
  exercises: a.exercises.map((e) => (e.key === key ? fn(e) : e)),
});

export const workout = {
  rename(name: string) {
    setActive((a) => ({ ...a, name }));
  },
  addExercises(ids: string[]) {
    setActive((a) => ({
      ...a,
      exercises: [...a.exercises, ...ids.map((id) => toActiveExercise(id, defaultRest(findExercise(state.data, id).kind), '', []))],
    }));
  },
  removeExercise(key: string) {
    setActive((a) => ({
      ...a,
      exercises: a.exercises.filter((e) => e.key !== key),
      setTimer: a.setTimer?.exerciseKey === key ? null : a.setTimer,
    }));
  },
  moveExercise(key: string, delta: -1 | 1) {
    setActive((a) => {
      const list = [...a.exercises];
      const i = list.findIndex((e) => e.key === key);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= list.length) return a;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...a, exercises: list };
    });
  },
  setUnit(key: string, unit: Unit) {
    setActive((a) => mapEx(a, key, (e) => ({ ...e, unit })));
  },
  /** Changes an exercise's rest time, and saves it to the routine this workout came from. */
  setRest(key: string, rest: number) {
    const a = state.active;
    const ex = a?.exercises.find((e) => e.key === key);
    setActive((w) => mapEx(w, key, (e) => ({ ...e, rest })));
    if (!a?.routineId || !ex) return;
    setData((d) => ({
      ...d,
      routines: d.routines.map((r) =>
        r.id === a.routineId
          ? { ...r, exercises: r.exercises.map((re) => (re.exerciseId === ex.exerciseId ? { ...re, rest } : re)) }
          : r,
      ),
    }));
  },
  setNote(key: string, note: string) {
    setActive((a) => mapEx(a, key, (e) => ({ ...e, note })));
  },
  updateSet(key: string, index: number, patch: Partial<ActiveSet>) {
    setActive((a) => mapEx(a, key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? { ...s, ...patch } : s)) })));
  },
  addSet(key: string) {
    setActive((a) =>
      mapEx(a, key, (e) => {
        const last = e.sets[e.sets.length - 1];
        const next: ActiveSet = last
          ? { ...last, done: false }
          : { weight: null, reps: null, seconds: null, done: false };
        return { ...e, sets: [...e.sets, next] };
      }),
    );
  },
  removeSet(key: string, index: number) {
    setActive((a) => mapEx(a, key, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== index) })));
  },
  /** Ticks a set off (filling blanks from last time) and starts the rest timer. */
  toggleDone(key: string, index: number) {
    setActive((a) => {
      const ex = a.exercises.find((e) => e.key === key);
      if (!ex) return a;
      const set = ex.sets[index];
      if (!set) return a;
      if (set.done) return mapEx(a, key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? { ...s, done: false } : s)) }));
      const prev = previousSets(state.data, ex.exerciseId)[index];
      const filled: ActiveSet = {
        weight: set.weight ?? prev?.weight ?? null,
        reps: set.reps ?? prev?.reps ?? null,
        seconds: set.seconds ?? prev?.seconds ?? null,
        distance: set.distance ?? prev?.distance ?? null,
        speed: set.speed ?? prev?.speed ?? null,
        incline: set.incline ?? prev?.incline ?? null,
        done: true,
      };
      const next = mapEx(a, key, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === index ? filled : s)) }));
      const timerOnThis = a.setTimer?.exerciseKey === key && a.setTimer.setIndex === index;
      return {
        ...next,
        setTimer: timerOnThis ? null : a.setTimer,
        rest: ex.rest > 0 ? { endsAt: Date.now() + ex.rest * 1000, total: ex.rest } : a.rest,
      };
    });
  },
  startSetTimer(key: string, index: number) {
    setActive((a) => {
      const ex = a.exercises.find((e) => e.key === key);
      const set = ex?.sets[index];
      if (!ex || !set) return a;
      const prev = previousSets(state.data, ex.exerciseId)[index];
      const seconds = set.seconds ?? prev?.seconds ?? 60;
      const withSeconds = mapEx(a, key, (e) => ({
        ...e,
        sets: e.sets.map((s, i) => (i === index ? { ...s, seconds } : s)),
      }));
      return { ...withSeconds, setTimer: { exerciseKey: key, setIndex: index, endsAt: Date.now() + seconds * 1000 } };
    });
  },
  stopSetTimer() {
    setActive((a) => ({ ...a, setTimer: null }));
  },
  startRest(seconds: number) {
    setActive((a) => ({ ...a, rest: { endsAt: Date.now() + seconds * 1000, total: seconds } }));
  },
  adjustRest(delta: number) {
    setActive((a) => {
      if (!a.rest) return a;
      const endsAt = Math.max(Date.now(), a.rest.endsAt + delta * 1000);
      return { ...a, rest: { endsAt, total: Math.max(1, a.rest.total + delta) } };
    });
  },
  skipRest() {
    setActive((a) => ({ ...a, rest: null }));
  },
};

/** Saves the checked-off sets as a workout. Returns its id, or null when nothing was checked off. */
export function finishWorkout(): string | null {
  const a = state.active;
  if (!a) return null;
  const exercises = a.exercises
    .map((e) => ({
      exerciseId: e.exerciseId,
      unit: e.unit ?? state.data.unit,
      note: e.note,
      sets: e.sets.filter((s) => s.done).map(({ done: _done, ...set }) => set),
    }))
    .filter((e) => e.sets.length);
  if (!exercises.length) return null;
  const w: Workout = {
    id: a.id,
    name: a.name.trim() || 'Workout',
    routineId: a.routineId,
    startedAt: a.startedAt,
    endedAt: Date.now(),
    exercises,
    records: [],
  };
  w.records = findRecords(
    w,
    state.data.workouts,
    (id) => findExercise(state.data, id).kind,
    (id) => exercises.find((e) => e.exerciseId === id)?.unit ?? state.data.unit,
    state.data.distanceUnit ?? 'km',
  );
  state = {
    ...state,
    active: null,
    data: { ...state.data, workouts: [w, ...state.data.workouts].sort((x, y) => y.startedAt - x.startedAt) },
  };
  scheduleSave();
  emit();
  return w.id;
}

// ---------- history ----------

export function deleteWorkout(id: string) {
  setData((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));
}

/** Copies the weights and reps from a finished workout into its routine as the new targets. */
export function updateRoutineFromWorkout(workoutId: string) {
  const w = state.data.workouts.find((x) => x.id === workoutId);
  const r = w?.routineId ? state.data.routines.find((x) => x.id === w.routineId) : undefined;
  if (!w || !r) return false;
  const updated: Routine = {
    ...r,
    exercises: r.exercises.map((re) => {
      const done = w.exercises.find((e) => e.exerciseId === re.exerciseId);
      return done ? { ...re, unit: done.unit ?? re.unit, sets: done.sets.map((s) => ({ ...s })) } : re;
    }),
  };
  saveRoutine(updated);
  return true;
}

export function routineFromWorkout(workoutId: string) {
  const w = state.data.workouts.find((x) => x.id === workoutId);
  if (!w) return null;
  const r: Routine = {
    id: newId(),
    name: w.name,
    exercises: w.exercises.map((e) => ({ exerciseId: e.exerciseId, unit: e.unit, rest: 90, note: e.note, sets: e.sets.map((s) => ({ ...s })) })),
  };
  saveRoutine(r);
  return r.id;
}

// ---------- backup ----------

/** The whole app's data as readable JSON: routines, history, custom exercises and settings. */
export function exportJson() {
  return JSON.stringify({ app: 'Setbook', exportedAt: new Date().toISOString(), ...state.data }, null, 2);
}

/**
 * Restores a backup (the new .json files and the old one-line .txt ones). Routines, exercises and
 * workouts are added to what's already here (nothing is deleted or duplicated); settings are taken from the backup.
 */
export function importJson(text: string) {
  let parsed: Partial<AppData>;
  try {
    // Old backups were shared as text, so tolerate anything around the JSON (a share title, spaces).
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    parsed = JSON.parse(start >= 0 && end > start ? text.slice(start, end + 1) : text) as Partial<AppData>;
  } catch {
    throw new Error('This file is not a Setbook backup.');
  }
  if (!parsed || !Array.isArray(parsed.workouts) || !Array.isArray(parsed.routines)) {
    throw new Error('This does not look like a Setbook backup.');
  }
  setData((d) => {
    const merge = <T extends { id: string }>(a: T[], b: T[]) => {
      const ids = new Set(a.map((x) => x.id));
      return [...a, ...b.filter((x) => !ids.has(x.id))];
    };
    return {
      ...d,
      unit: parsed.unit ?? d.unit,
      distanceUnit: parsed.distanceUnit ?? d.distanceUnit,
      plates: parsed.plates ?? d.plates,
      plateBase: parsed.plateBase ? { ...d.plateBase, ...parsed.plateBase } : d.plateBase,
      theme: parsed.theme ?? d.theme,
      routines: merge(d.routines, parsed.routines ?? []),
      customExercises: merge(d.customExercises, parsed.customExercises ?? []),
      workouts: merge(d.workouts, parsed.workouts ?? []).sort((x, y) => y.startedAt - x.startedAt),
    };
  });
}

// ---------- example data ----------

const S = (weight: number | null, reps: number | null, seconds: number | null = null): SetEntry => ({ weight, reps, seconds });
const repeat = (n: number, s: SetEntry) => Array.from({ length: n }, () => ({ ...s }));

export function sampleRoutines(): Routine[] {
  return [
    {
      id: newId(),
      name: 'Push Day',
      exercises: [
        { exerciseId: 'bench-press-barbell', rest: 120, note: '', sets: [S(60, 10), S(70, 8), S(75, 6), S(75, 6)] },
        { exerciseId: 'incline-bench-press-dumbbell', rest: 90, note: '', sets: repeat(3, S(24, 10)) },
        { exerciseId: 'shoulder-press-dumbbell', rest: 90, note: '', sets: repeat(3, S(20, 10)) },
        { exerciseId: 'lateral-raise-dumbbell', rest: 60, note: '', sets: repeat(3, S(10, 15)) },
        { exerciseId: 'triceps-pushdown-cable', rest: 60, note: '', sets: repeat(3, S(30, 12)) },
      ],
    },
    {
      id: newId(),
      name: 'Pull Day',
      exercises: [
        { exerciseId: 'bent-over-row-barbell', rest: 120, note: '', sets: repeat(4, S(60, 8)) },
        { exerciseId: 'lat-pulldown-cable', rest: 90, note: '', sets: repeat(3, S(55, 10)) },
        { exerciseId: 'face-pull-cable', rest: 60, note: '', sets: repeat(3, S(20, 15)) },
        { exerciseId: 'shrug-dumbbell', rest: 60, note: '', sets: repeat(3, S(30, 12)) },
        { exerciseId: 'preacher-curl-barbell', rest: 60, note: '', sets: repeat(3, S(25, 10)) },
      ],
    },
    {
      id: newId(),
      name: 'Leg Day',
      exercises: [
        { exerciseId: 'squat-barbell', rest: 150, note: '', sets: [S(60, 10), S(80, 8), S(100, 6), S(100, 6)] },
        { exerciseId: 'deadlift-barbell', rest: 150, note: '', sets: [S(60, 10), S(100, 6), S(120, 3)] },
        { exerciseId: 'leg-press-machine', rest: 90, note: '', sets: repeat(4, S(150, 10)) },
        { exerciseId: 'lying-leg-curl-machine', rest: 60, note: '', sets: repeat(4, S(40, 12)) },
        { exerciseId: 'standing-calf-raise-dumbbell', rest: 60, note: '', sets: repeat(4, S(30, 20)) },
      ],
    },
    {
      id: newId(),
      name: 'Abs Circuit',
      exercises: [
        { exerciseId: 'plank-bodyweight', rest: 0, note: 'Do the whole circuit, rest, then repeat 3 times.', sets: repeat(3, S(null, null, 60)) },
        { exerciseId: 'bicycle-crunch-bodyweight', rest: 0, note: '', sets: repeat(3, S(null, 20)) },
        { exerciseId: 'dead-bug-bodyweight', rest: 0, note: '', sets: repeat(3, S(null, 12)) },
        { exerciseId: 'russian-twist-bodyweight', rest: 0, note: '', sets: repeat(3, S(null, 20)) },
        { exerciseId: 'side-plank-bodyweight', rest: 60, note: '', sets: repeat(3, S(null, null, 30)) },
      ],
    },
  ];
}

export function addSampleRoutines() {
  setData((d) => ({ ...d, routines: [...d.routines, ...sampleRoutines()] }));
}

/** Eight weeks of made-up training with steady progress, flagged as example data. */
export function loadExampleHistory() {
  const routines = sampleRoutines();
  const day = 86400000;
  const today = new Date();
  today.setHours(18, 0, 0, 0);
  const workouts: Workout[] = [];
  const weeks = 8;
  let seed = 7;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let wk = 0; wk < weeks; wk++) {
    [0, 2, 4, 5].forEach((offset, i) => {
      const r = routines[i];
      const start = today.getTime() - (weeks - wk) * 7 * day + offset * day;
      if (start > Date.now()) return;
      if (rand() < 0.1) return; // the odd skipped session
      const progress = 1 + wk * 0.025;
      workouts.push({
        id: newId(),
        name: r.name,
        routineId: null,
        startedAt: start,
        endedAt: start + (45 + Math.round(rand() * 25)) * 60000,
        example: true,
        records: [],
        exercises: r.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          note: '',
          sets: e.sets.map((s) => ({
            weight: s.weight != null ? Math.round((s.weight * progress) / 2.5) * 2.5 : null,
            reps: s.reps != null ? s.reps + (rand() < 0.3 ? 1 : 0) : null,
            seconds: s.seconds != null ? Math.round(s.seconds * progress) : null,
          })),
        })),
      });
    });
  }
  setData((d) => ({ ...d, workouts: [...d.workouts, ...workouts].sort((x, y) => y.startedAt - x.startedAt) }));
}

export function removeExampleHistory() {
  setData((d) => ({ ...d, workouts: d.workouts.filter((w) => !w.example) }));
}
