/** How an exercise is measured. */
export type ExerciseKind =
  | 'weight_reps' // e.g. Bench Press: 80 kg x 8
  | 'reps' // e.g. Push Up: 20 reps
  | 'time' // e.g. Plank: 1:00 (counts down)
  | 'cardio'; // e.g. Treadmill: 30 min, 5 km, 10 km/h, 2% incline (no timer)

export type Exercise = {
  id: string;
  name: string;
  muscle: string;
  equipment: string;
  kind: ExerciseKind;
  custom?: boolean;
  /** How the weight is loaded, for the plate calculator. */
  loading?: 'barbell' | 'plates';
  /** Cardio machines that have speed and incline (treadmill). */
  treadmill?: boolean;
};

/** One set. Weight is always stored in kilograms, time in seconds, distance in km, speed in km/h. */
export type SetEntry = {
  weight: number | null;
  reps: number | null;
  seconds: number | null;
  distance?: number | null;
  speed?: number | null;
  incline?: number | null;
};

export type RoutineExercise = {
  exerciseId: string;
  /** Unit this exercise's weights are shown and typed in. Missing = app default. */
  unit?: Unit;
  /** Rest after each set, in seconds. 0 = off. */
  rest: number;
  note: string;
  sets: SetEntry[];
};

export type Routine = {
  id: string;
  name: string;
  exercises: RoutineExercise[];
};

export type ActiveSet = SetEntry & { done: boolean };

export type ActiveExercise = {
  key: string;
  exerciseId: string;
  unit: Unit;
  rest: number;
  note: string;
  sets: ActiveSet[];
};

export type ActiveWorkout = {
  id: string;
  name: string;
  routineId: string | null;
  startedAt: number;
  exercises: ActiveExercise[];
  /** Rest countdown currently running. */
  rest: { endsAt: number; total: number } | null;
  /** Timed set currently running (e.g. a plank). */
  setTimer: { exerciseKey: string; setIndex: number; endsAt: number } | null;
};

export type PersonalRecord = {
  exerciseId: string;
  label: string; // e.g. "Heaviest weight"
  value: string; // formatted at the time it was set
};

export type Workout = {
  id: string;
  name: string;
  routineId: string | null;
  startedAt: number;
  endedAt: number;
  exercises: { exerciseId: string; unit?: Unit; note: string; sets: SetEntry[] }[];
  records: PersonalRecord[];
  example?: boolean;
};

export type Unit = 'kg' | 'lbs';
export type DistanceUnit = 'km' | 'mi';
export type BackgroundId = 'black' | 'slate' | 'midnight' | 'graphite';
export type HighlightId = 'blue' | 'violet' | 'amber' | 'pink' | 'cyan';

export type AppData = {
  version: 1;
  unit: Unit;
  routines: Routine[];
  customExercises: Exercise[];
  workouts: Workout[]; // newest first
  distanceUnit?: DistanceUnit;
  /** Plates you have, per unit, for the plate calculator. */
  plates?: { kg: number[]; lbs: number[] };
  /** Starting weight (bar or sled) per exercise for the plate calculator, in kg. */
  plateBase?: Record<string, number>;
  /** Color theme picked in Settings. Missing = Black + Blue. */
  theme?: { background: BackgroundId; highlight: HighlightId };
};
