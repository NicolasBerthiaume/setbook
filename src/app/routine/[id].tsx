import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExercisePicker } from '@/components/exercise-list';
import { RestPicker } from '@/components/rest-picker';
import { SetInput } from '@/components/set-input';
import { Btn, Card, Chip, ExerciseBadge, IconBtn, Label, Muted, T, UnitToggle } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { displayName } from '@/lib/exercises';
import { clock, fromDisplay, newId, num, toDisplay } from '@/lib/format';
import { defaultRest, findExercise, preferredUnit, previousSets, saveRoutine, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { Routine, RoutineExercise, SetEntry } from '@/lib/types';

export default function RoutineEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const existing = data.routines.find((r) => r.id === id);
  const [draft, setDraft] = useState<Routine>(() =>
    existing ? structuredClone(existing) : { id: newId(), name: '', exercises: [] },
  );
  const [picking, setPicking] = useState(false);
  const [restFor, setRestFor] = useState<number | null>(null);

  const updateEx = (i: number, fn: (e: RoutineExercise) => RoutineExercise) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e, j) => (j === i ? fn(e) : e)) }));

  const move = (i: number, delta: number) =>
    setDraft((d) => {
      const list = [...d.exercises];
      const j = i + delta;
      if (j < 0 || j >= list.length) return d;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...d, exercises: list };
    });

  const addExercises = (ids: string[]) =>
    setDraft((d) => ({
      ...d,
      exercises: [
        ...d.exercises,
        ...ids.map((exerciseId) => {
          const prev = previousSets(data, exerciseId);
          const sets: SetEntry[] = prev.length
            ? prev.map((s) => ({ ...s }))
            : Array.from({ length: findExercise(data, exerciseId).kind === 'cardio' ? 1 : 3 }, () => ({ weight: null, reps: null, seconds: null }));
          return { exerciseId, unit: preferredUnit(data, exerciseId), rest: defaultRest(findExercise(data, exerciseId).kind), note: '', sets };
        }),
      ],
    }));

  const save = () => {
    if (!draft.name.trim()) {
      notify('Name your routine', 'Give the routine a name, like "Leg Day", before saving.');
      return;
    }
    saveRoutine({ ...draft, name: draft.name.trim() });
    router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: existing ? 'Edit routine' : 'New routine',
          headerRight: () => <Btn small title="Save" onPress={save} />,
        }}
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 + insets.bottom }} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 6 }}>
            <Label>Routine name</Label>
            <TextInput
              value={draft.name}
              onChangeText={(name) => setDraft((d) => ({ ...d, name }))}
              placeholder="e.g. Leg Day"
              placeholderTextColor={c.muted}
              style={{ color: c.text, fontSize: 20, fontWeight: '700', backgroundColor: c.surface, borderRadius: 12, padding: 14 }}
            />
          </View>

          {draft.exercises.length === 0 ? (
            <Muted style={{ textAlign: 'center', paddingVertical: 12 }}>
              Add exercises, then set the target sets, weight or reps, and rest time for each.
            </Muted>
          ) : null}

          {draft.exercises.map((e, i) => {
            const info = findExercise(data, e.exerciseId);
            const kind = info.kind;
            const unit = e.unit ?? preferredUnit(data, e.exerciseId);
            return (
              <Card key={i + e.exerciseId}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ExerciseBadge name={info.name} muscle={info.muscle} size={34} />
                  <T style={{ flex: 1, fontWeight: '700' }}>{displayName(info)}</T>
                  <IconBtn name="arrow-up" size={18} label="Move up" onPress={() => move(i, -1)} />
                  <IconBtn name="arrow-down" size={18} label="Move down" onPress={() => move(i, 1)} />
                  <IconBtn
                    name="trash-outline"
                    size={18}
                    color={c.danger}
                    label="Remove exercise"
                    onPress={() => setDraft((d) => ({ ...d, exercises: d.exercises.filter((_, j) => j !== i) }))}
                  />
                </View>

                {kind === 'weight_reps' ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Muted style={{ fontSize: 12 }}>Weight unit for this exercise</Muted>
                    <UnitToggle value={unit} onChange={(u) => updateEx(i, (x) => ({ ...x, unit: u }))} />
                  </View>
                ) : null}

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Muted style={{ fontSize: 12 }}>Rest between sets</Muted>
                  <Chip icon="timer-outline" label={`Rest: ${e.rest ? clock(e.rest) : 'OFF'}`} active={e.rest > 0} onPress={() => setRestFor(i)} />
                </View>

                <TextInput
                  value={e.note}
                  onChangeText={(note) => updateEx(i, (x) => ({ ...x, note }))}
                  placeholder="Note (optional)"
                  placeholderTextColor={c.muted}
                  style={{ color: c.text, fontSize: 15, backgroundColor: c.surface2, borderRadius: 10, padding: 10 }}
                />

                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <Label style={{ width: 36, textAlign: 'center' }}>Set</Label>
                  {kind === 'weight_reps' ? (
                    <>
                      <Label style={{ flex: 1, textAlign: 'center' }}>{unit}</Label>
                      <Label style={{ flex: 1, textAlign: 'center' }}>Reps</Label>
                    </>
                  ) : (
                    <Label style={{ flex: 2, textAlign: 'center' }}>{kind === 'time' ? 'Time' : kind === 'cardio' ? 'Minutes' : 'Reps'}</Label>
                  )}
                  <View style={{ width: 34 }} />
                </View>

                {e.sets.map((s, si) => {
                  const setPatch = (patch: Partial<SetEntry>) =>
                    updateEx(i, (x) => ({ ...x, sets: x.sets.map((y, k) => (k === si ? { ...y, ...patch } : y)) }));
                  return (
                    <View key={si} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <View style={{ width: 36, alignItems: 'center' }}>
                        <T style={{ fontWeight: '700' }}>{si + 1}</T>
                      </View>
                      {kind === 'weight_reps' ? (
                        <>
                          <SetInput
                            accessibilityLabel={`Set ${si + 1} target weight`}
                            mode="decimal"
                            value={s.weight == null ? null : Number(num(toDisplay(s.weight, unit)))}
                            onChange={(v) => setPatch({ weight: v == null ? null : fromDisplay(v, unit) })}
                            placeholder="–"
                          />
                          <SetInput
                            accessibilityLabel={`Set ${si + 1} target reps`}
                            mode="integer"
                            value={s.reps}
                            onChange={(v) => setPatch({ reps: v })}
                            placeholder="–"
                          />
                        </>
                      ) : (
                        <View style={{ flex: 2, flexDirection: 'row' }}>
                          <SetInput
                            accessibilityLabel={`Set ${si + 1} target`}
                            mode={kind === 'time' ? 'clock' : kind === 'cardio' ? 'decimal' : 'integer'}
                            value={kind === 'time' ? s.seconds : kind === 'cardio' ? (s.seconds == null ? null : Number(num(s.seconds / 60))) : s.reps}
                            onChange={(v) =>
                              setPatch(
                                kind === 'time'
                                  ? { seconds: v }
                                  : kind === 'cardio'
                                    ? { seconds: v == null ? null : Math.round(v * 60) }
                                    : { reps: v },
                              )
                            }
                            placeholder={kind === 'time' ? '0:00' : '–'}
                          />
                        </View>
                      )}
                      <IconBtn
                        name="close"
                        size={18}
                        color={c.muted}
                        label={`Remove set ${si + 1}`}
                        onPress={() => updateEx(i, (x) => ({ ...x, sets: x.sets.filter((_, k) => k !== si) }))}
                      />
                    </View>
                  );
                })}
                <Pressable
                  onPress={() =>
                    updateEx(i, (x) => ({
                      ...x,
                      sets: [...x.sets, x.sets.length ? { ...x.sets[x.sets.length - 1] } : { weight: null, reps: null, seconds: null }],
                    }))
                  }
                  style={{ paddingVertical: 8, alignItems: 'center' }}>
                  <T style={{ color: c.accent, fontWeight: '600' }}>+ Add set</T>
                </Pressable>
              </Card>
            );
          })}

          <Btn title="Add exercises" icon="add" variant="secondary" onPress={() => setPicking(true)} />
          <Btn title="Save routine" onPress={save} />
        </ScrollView>
      </KeyboardAvoidingView>
      <ExercisePicker visible={picking} onClose={() => setPicking(false)} onDone={addExercises} />
      <RestPicker
        visible={restFor != null}
        value={restFor != null ? (draft.exercises[restFor]?.rest ?? 0) : 0}
        title={restFor != null && draft.exercises[restFor] ? displayName(findExercise(data, draft.exercises[restFor].exerciseId)) : undefined}
        onClose={() => setRestFor(null)}
        onSave={(rest) => restFor != null && updateEx(restFor, (x) => ({ ...x, rest }))}
      />
    </>
  );
}
