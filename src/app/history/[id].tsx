import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Card, ExerciseBadge, Icon, Label, Muted, Stat, T } from '@/components/ui';
import { confirm } from '@/lib/confirm';
import { displayName, kindLabel } from '@/lib/exercises';
import { bigNumber, dayLabel, duration, setLabel, timeOfDay, toDisplay } from '@/lib/format';
import { deleteWorkout, findExercise, routineFromWorkout, updateRoutineFromWorkout, useStore } from '@/lib/store';
import { workoutSetCount, workoutVolume } from '@/lib/stats';
import { useColors } from '@/lib/theme';

export default function WorkoutDetail() {
  const { id, done } = useLocalSearchParams<{ id: string; done?: string }>();
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [routineUpdated, setRoutineUpdated] = useState(false);
  const w = data.workouts.find((x) => x.id === id);

  if (!w) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <Muted>This workout was deleted.</Muted>
      </View>
    );
  }

  const routine = w.routineId ? data.routines.find((r) => r.id === w.routineId) : undefined;

  return (
    <>
      <Stack.Screen options={{ title: done ? 'Workout complete' : 'Workout detail' }} />
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 + insets.bottom }}>
        {done ? (
          <Card style={{ backgroundColor: c.goodSoft, alignItems: 'center' }}>
            <Icon name="checkmark-circle" size={40} color={c.good} />
            <T style={{ fontSize: 20, fontWeight: '800' }}>Nice work!</T>
            <Muted style={{ textAlign: 'center' }}>Your workout is saved.</Muted>
          </Card>
        ) : null}

        <View style={{ gap: 4 }}>
          <T style={{ fontSize: 26, fontWeight: '800' }}>{w.name}</T>
          <Muted>
            {dayLabel(w.startedAt)} at {timeOfDay(w.startedAt)}
            {w.example ? ' · example data' : ''}
          </Muted>
        </View>

        <View style={{ flexDirection: 'row' }}>
          <Stat label="Duration" value={duration((w.endedAt - w.startedAt) / 1000)} />
          <Stat label="Volume" value={`${bigNumber(toDisplay(workoutVolume(w), data.unit))} ${data.unit}`} />
          <Stat label="Sets" value={String(workoutSetCount(w))} />
        </View>

        {w.records.length ? (
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="trophy" color={c.gold} />
              <T style={{ fontWeight: '700' }}>
                {w.records.length} personal record{w.records.length > 1 ? 's' : ''}
              </T>
            </View>
            {w.records.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <T style={{ flex: 1 }} numberOfLines={1}>
                  {displayName(findExercise(data, r.exerciseId))}
                </T>
                <Muted>{r.label}</Muted>
                <T style={{ fontWeight: '700', color: c.gold }}>{r.value}</T>
              </View>
            ))}
          </Card>
        ) : null}

        {done && routine ? (
          <Btn
            title={routineUpdated ? `"${routine.name}" updated` : `Use today's numbers as targets in "${routine.name}"`}
            variant="secondary"
            icon={routineUpdated ? 'checkmark' : 'refresh'}
            disabled={routineUpdated}
            onPress={() => setRoutineUpdated(updateRoutineFromWorkout(w.id))}
          />
        ) : null}

        {w.exercises.map((e, i) => {
          const info = findExercise(data, e.exerciseId);
          return (
            <View key={i} style={{ gap: 6 }}>
              <Pressable onPress={() => router.push(`/exercise/${info.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ExerciseBadge name={info.name} muscle={info.muscle} />
                <T style={{ color: c.accent, fontSize: 18, fontWeight: '700', flex: 1 }}>{displayName(info)}</T>
              </Pressable>
              {e.note ? <Muted style={{ fontStyle: 'italic' }}>{e.note}</Muted> : null}
              <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 6 }}>
                <Label style={{ width: 48 }}>Set</Label>
                <Label>{kindLabel(info.kind)}</Label>
              </View>
              <View style={{ borderRadius: 12, overflow: 'hidden' }}>
                {e.sets.map((s, si) => (
                  <View
                    key={si}
                    style={{ flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12, backgroundColor: si % 2 ? c.surface : c.surface2 }}>
                    <T style={{ width: 48, fontWeight: '700' }}>{si + 1}</T>
                    <T style={{ fontVariant: ['tabular-nums'] }}>{setLabel(info.kind, s, e.unit ?? data.unit, data.distanceUnit)}</T>
                  </View>
                ))}
              </View>
            </View>
          );
        })}

        <View style={{ gap: 10, marginTop: 8 }}>
          {!routine ? (
            <Btn
              title="Save as a routine"
              icon="clipboard-outline"
              variant="secondary"
              onPress={() => {
                const rid = routineFromWorkout(w.id);
                if (rid) router.push(`/routine/${rid}`);
              }}
            />
          ) : null}
          <Btn
            title="Delete workout"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirm('Delete workout?', 'This removes it from your history and charts.', 'Delete', true)) {
                deleteWorkout(w.id);
                router.back();
              }
            }}
          />
        </View>
      </ScrollView>
    </>
  );
}
