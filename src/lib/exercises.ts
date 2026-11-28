import type { Exercise, ExerciseKind } from './types';

export const MUSCLES = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio', 'Full body'] as const;
export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Machine', 'Cable', 'Bodyweight', 'Kettlebell', 'Band', 'Other'] as const;

type Raw = [name: string, muscle: string, equipment: string, kind: ExerciseKind];

const RAW: Raw[] = [
  ['Bench Press', 'Chest', 'Barbell', 'weight_reps'],
  ['Bench Press', 'Chest', 'Dumbbell', 'weight_reps'],
  ['Incline Bench Press', 'Chest', 'Barbell', 'weight_reps'],
  ['Incline Bench Press', 'Chest', 'Dumbbell', 'weight_reps'],
  ['Decline Bench Press', 'Chest', 'Barbell', 'weight_reps'],
  ['Chest Press', 'Chest', 'Machine', 'weight_reps'],
  ['Chest Fly', 'Chest', 'Cable', 'weight_reps'],
  ['Chest Fly', 'Chest', 'Dumbbell', 'weight_reps'],
  ['Pec Deck', 'Chest', 'Machine', 'weight_reps'],
  ['Push Up', 'Chest', 'Bodyweight', 'reps'],
  ['Dip', 'Chest', 'Bodyweight', 'reps'],

  ['Deadlift', 'Back', 'Barbell', 'weight_reps'],
  ['Bent Over Row', 'Back', 'Barbell', 'weight_reps'],
  ['Single Arm Row', 'Back', 'Dumbbell', 'weight_reps'],
  ['T-Bar Row', 'Back', 'Machine', 'weight_reps'],
  ['Lat Pulldown', 'Back', 'Cable', 'weight_reps'],
  ['Seated Row', 'Back', 'Cable', 'weight_reps'],
  ['Pull Up', 'Back', 'Bodyweight', 'reps'],
  ['Chin Up', 'Back', 'Bodyweight', 'reps'],
  ['Assisted Pull Up', 'Back', 'Machine', 'weight_reps'],
  ['Shrug', 'Back', 'Dumbbell', 'weight_reps'],
  ['Shrug', 'Back', 'Barbell', 'weight_reps'],
  ['Back Extension', 'Back', 'Bodyweight', 'reps'],

  ['Squat', 'Legs', 'Barbell', 'weight_reps'],
  ['Front Squat', 'Legs', 'Barbell', 'weight_reps'],
  ['Hack Squat', 'Legs', 'Machine', 'weight_reps'],
  ['Goblet Squat', 'Legs', 'Dumbbell', 'weight_reps'],
  ['Romanian Deadlift', 'Legs', 'Barbell', 'weight_reps'],
  ['Romanian Deadlift', 'Legs', 'Dumbbell', 'weight_reps'],
  ['Leg Press', 'Legs', 'Machine', 'weight_reps'],
  ['Leg Extension', 'Legs', 'Machine', 'weight_reps'],
  ['Lying Leg Curl', 'Legs', 'Machine', 'weight_reps'],
  ['Seated Leg Curl', 'Legs', 'Machine', 'weight_reps'],
  ['Bulgarian Split Squat', 'Legs', 'Dumbbell', 'weight_reps'],
  ['Walking Lunge', 'Legs', 'Dumbbell', 'weight_reps'],
  ['Hip Thrust', 'Legs', 'Barbell', 'weight_reps'],
  ['Hip Abduction', 'Legs', 'Machine', 'weight_reps'],
  ['Standing Calf Raise', 'Legs', 'Dumbbell', 'weight_reps'],
  ['Standing Calf Raise', 'Legs', 'Machine', 'weight_reps'],
  ['Seated Calf Raise', 'Legs', 'Machine', 'weight_reps'],

  ['Overhead Press', 'Shoulders', 'Barbell', 'weight_reps'],
  ['Shoulder Press', 'Shoulders', 'Dumbbell', 'weight_reps'],
  ['Shoulder Press', 'Shoulders', 'Machine', 'weight_reps'],
  ['Arnold Press', 'Shoulders', 'Dumbbell', 'weight_reps'],
  ['Lateral Raise', 'Shoulders', 'Dumbbell', 'weight_reps'],
  ['Lateral Raise', 'Shoulders', 'Cable', 'weight_reps'],
  ['Front Raise', 'Shoulders', 'Dumbbell', 'weight_reps'],
  ['Rear Delt Fly', 'Shoulders', 'Dumbbell', 'weight_reps'],
  ['Face Pull', 'Shoulders', 'Cable', 'weight_reps'],
  ['Upright Row', 'Shoulders', 'Barbell', 'weight_reps'],

  ['Bicep Curl', 'Arms', 'Dumbbell', 'weight_reps'],
  ['Bicep Curl', 'Arms', 'Barbell', 'weight_reps'],
  ['Bicep Curl', 'Arms', 'Cable', 'weight_reps'],
  ['Hammer Curl', 'Arms', 'Dumbbell', 'weight_reps'],
  ['Preacher Curl', 'Arms', 'Barbell', 'weight_reps'],
  ['Concentration Curl', 'Arms', 'Dumbbell', 'weight_reps'],
  ['Triceps Pushdown', 'Arms', 'Cable', 'weight_reps'],
  ['Overhead Triceps Extension', 'Arms', 'Dumbbell', 'weight_reps'],
  ['Overhead Triceps Extension', 'Arms', 'Cable', 'weight_reps'],
  ['Skull Crusher', 'Arms', 'Barbell', 'weight_reps'],
  ['Close Grip Bench Press', 'Arms', 'Barbell', 'weight_reps'],
  ['Wrist Curl', 'Arms', 'Dumbbell', 'weight_reps'],

  ['Plank', 'Core', 'Bodyweight', 'time'],
  ['Side Plank', 'Core', 'Bodyweight', 'time'],
  ['Hollow Hold', 'Core', 'Bodyweight', 'time'],
  ['Crunch', 'Core', 'Bodyweight', 'reps'],
  ['Bicycle Crunch', 'Core', 'Bodyweight', 'reps'],
  ['Reverse Crunch', 'Core', 'Bodyweight', 'reps'],
  ['Dead Bug', 'Core', 'Bodyweight', 'reps'],
  ['Russian Twist', 'Core', 'Bodyweight', 'reps'],
  ['Mountain Climber', 'Core', 'Bodyweight', 'time'],
  ['Hanging Leg Raise', 'Core', 'Bodyweight', 'reps'],
  ['Ab Wheel Rollout', 'Core', 'Bodyweight', 'reps'],
  ['Cable Crunch', 'Core', 'Cable', 'weight_reps'],

  ['Treadmill', 'Cardio', 'Machine', 'cardio'],
  ['Running', 'Cardio', 'Other', 'cardio'],
  ['Walking', 'Cardio', 'Other', 'cardio'],
  ['Cycling', 'Cardio', 'Machine', 'cardio'],
  ['Elliptical', 'Cardio', 'Machine', 'cardio'],
  ['Rowing', 'Cardio', 'Machine', 'cardio'],
  ['Stair Climber', 'Cardio', 'Machine', 'cardio'],
  ['Jump Rope', 'Cardio', 'Other', 'time'],

  ['Burpee', 'Full body', 'Bodyweight', 'reps'],
  ['Kettlebell Swing', 'Full body', 'Kettlebell', 'weight_reps'],
  ['Clean and Press', 'Full body', 'Barbell', 'weight_reps'],
  ["Farmer's Carry", 'Full body', 'Dumbbell', 'time'],
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Machines you load with plates (no bar), for the plate calculator. */
const PLATE_LOADED = new Set(['Leg Press', 'Hack Squat', 'T-Bar Row', 'Seated Calf Raise']);

export const LIBRARY: Exercise[] = RAW.map(([name, muscle, equipment, kind]) => ({
  id: slug(`${name}-${equipment}`),
  name: name === 'Running' ? 'Running (Outdoor)' : name,
  muscle,
  equipment,
  kind,
  loading: equipment === 'Barbell' ? 'barbell' : PLATE_LOADED.has(name) ? 'plates' : undefined,
  treadmill: name === 'Treadmill' ? true : undefined,
}));

/** "Squat (Barbell)", or just "Plank" for bodyweight moves. */
export function displayName(e: Exercise) {
  if (e.kind === 'cardio') return e.name;
  return e.equipment && e.equipment !== 'Bodyweight' && e.equipment !== 'Other'
    ? `${e.name} (${e.equipment})`
    : e.name;
}

export function kindLabel(kind: ExerciseKind) {
  return kind === 'weight_reps' ? 'Weight & reps' : kind === 'reps' ? 'Reps only' : kind === 'cardio' ? 'Cardio' : 'Timed hold';
}
