import Ionicons from '@expo/vector-icons/Ionicons';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExercisePicker } from '@/components/exercise-list';
import { PlateSheet } from '@/components/plate-sheet';
import { RestPicker } from '@/components/rest-picker';
import { SetInput } from '@/components/set-input';
import { Btn, Chip, ExerciseBadge, IconBtn, Label, Muted, Stat, T, UnitToggle } from '@/components/ui';
import { useNow } from '@/components/workout-clock';
import { confirm, notify } from '@/lib/confirm';
import { displayName } from '@/lib/exercises';
import { bigNumber, clock, distFromDisplay, distToDisplay, fromDisplay, num, setLabel, speedLabel, toDisplay } from '@/lib/format';
import { discardWorkout, findExercise, finishWorkout, previousSets, useStore, workout } from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { ActiveExercise, ActiveSet } from '@/lib/types';

const QUICK_TIMERS = [30, 60, 90, 120, 180];

export default function WorkoutScreen() {
  useKeepAwake();
  const { data, active } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const now = useNow(!!active, 500);
  const [picking, setPicking] = useState(false);
  const [quickTimer, setQuickTimer] = useState(false);

  if (!active) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
        <Muted>No workout in progress.</Muted>
        <Btn title="Back" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  const doneSets = active.exercises.flatMap((e) => e.sets.filter((s) => s.done));
  const volume = doneSets.reduce((a, s) => a + (s.weight ?? 0) * (s.reps ?? 0), 0);

  const finish = async () => {
    if (!doneSets.length) {
      notify('Nothing to save yet', 'Tick off at least one set with the check button, or discard this workout.');
      return;
    }
    const unchecked = active.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);
    if (unchecked) {
      const ok = await confirm(
        'Finish workout?',
        `${unchecked} set${unchecked > 1 ? 's are' : ' is'} not ticked off and won't be saved.`,
        'Finish',
      );
      if (!ok) return;
    }
    const id = finishWorkout();
    if (id) router.replace({ pathname: '/history/[id]', params: { id, done: '1' } });
  };

  const discard = async () => {
    if (await confirm('Discard workout?', 'Everything you logged in this workout will be lost.', 'Discard', true)) {
      discardWorkout();
      router.back();
    }
  };

  const restLeft = active.rest ? Math.min(active.rest.total, Math.max(0, (active.rest.endsAt - now) / 1000)) : 0;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <IconBtn name="chevron-down" onPress={() => router.back()} label="Minimize workout" />
        <TextInput
          value={active.name}
          onChangeText={workout.rename}
          style={{ flex: 1, minWidth: 0, color: c.text, fontSize: 18, fontWeight: '700', paddingVertical: 6 }}
          accessibilityLabel="Workout name"
        />
        <IconBtn name="alarm-outline" onPress={() => setQuickTimer((v) => !v)} label="Rest timer" />
        <Btn title="Finish" small variant="good" onPress={finish} />
      </View>

      {quickTimer ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 10 }}>
          <Muted style={{ width: '100%' }}>Start a rest timer</Muted>
          {QUICK_TIMERS.map((s) => (
            <Chip
              key={s}
              label={clock(s)}
              onPress={() => {
                workout.startRest(s);
                setQuickTimer(false);
              }}
            />
          ))}
        </View>
      ) : null}

      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 16,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: c.line,
        }}>
        <Stat label="Duration" value={clock((now - active.startedAt) / 1000)} accent />
        <Stat label="Volume" value={`${bigNumber(toDisplay(volume, data.unit))} ${data.unit}`} />
        <Stat label="Sets" value={String(doneSets.length)} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 28, paddingBottom: 140 + insets.bottom }}
          keyboardShouldPersistTaps="handled">
          {active.exercises.length === 0 ? (
            <View style={{ alignItems: 'center', gap: 6, paddingVertical: 24 }}>
              <Ionicons name="barbell-outline" size={36} color={c.muted} />
              <T style={{ fontWeight: '700' }}>Empty workout</T>
              <Muted style={{ textAlign: 'center' }}>Add the exercises you are doing today.</Muted>
            </View>
          ) : null}

          {active.exercises.map((ex, i) => (
            <ExerciseBlock
              key={ex.key}
              ex={ex}
              first={i === 0}
              last={i === active.exercises.length - 1}
              timer={active.setTimer?.exerciseKey === ex.key ? active.setTimer : null}
              now={now}
            />
          ))}

          <View style={{ gap: 10 }}>
            <Btn title="Add exercises" icon="add" onPress={() => setPicking(true)} />
            <Btn title="Discard workout" variant="danger" onPress={discard} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {active.rest ? (
        <View
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12 + insets.bottom,
            backgroundColor: c.surface,
            borderRadius: 16,
            padding: 14,
            gap: 10,
            borderWidth: 1,
            borderColor: c.line,
            shadowColor: '#000',
            shadowOpacity: 0.3,
            shadowRadius: 12,
            elevation: 8,
          }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Label style={{ flex: 1 }}>Rest</Label>
            <Text style={{ color: c.text, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{clock(restLeft)}</Text>
          </View>
          <View style={{ height: 6, backgroundColor: c.surface2, borderRadius: 3, overflow: 'hidden' }}>
            <View
              style={{
                height: 6,
                width: `${Math.min(100, (restLeft / active.rest.total) * 100)}%`,
                backgroundColor: c.accent,
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Btn small variant="secondary" title="−15s" onPress={() => workout.adjustRest(-15)} style={{ flex: 1 }} />
            <Btn small variant="secondary" title="+15s" onPress={() => workout.adjustRest(15)} style={{ flex: 1 }} />
            <Btn small title="Skip" onPress={workout.skipRest} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}

      <ExercisePicker visible={picking} onClose={() => setPicking(false)} onDone={workout.addExercises} />
    </SafeAreaView>
  );
}

function ExerciseBlock({
  ex,
  first,
  last,
  timer,
  now,
}: {
  ex: ActiveExercise;
  first: boolean;
  last: boolean;
  timer: { setIndex: number; endsAt: number } | null;
  now: number;
}) {
  const { data } = useStore();
  const c = useColors();
  const info = findExercise(data, ex.exerciseId);
  const prev = previousSets(data, ex.exerciseId);
  const [menu, setMenu] = useState(false);
  const [showNote, setShowNote] = useState(!!ex.note);
  const [plates, setPlates] = useState(false);
  const kind = info.kind;
  const du = data.distanceUnit ?? 'km';

  const [restPicker, setRestPicker] = useState(false);

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <ExerciseBadge name={info.name} muscle={info.muscle} />
        <Pressable style={{ flex: 1 }} onPress={() => router.push(`/exercise/${info.id}`)}>
          <T style={{ color: c.accent, fontSize: 18, fontWeight: '700' }}>{displayName(info)}</T>
        </Pressable>
        <IconBtn name="ellipsis-vertical" onPress={() => setMenu((m) => !m)} label={`Options for ${displayName(info)}`} />
      </View>

      {menu ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {!first ? <Btn small variant="secondary" icon="arrow-up" title="Move up" onPress={() => workout.moveExercise(ex.key, -1)} /> : null}
          {!last ? <Btn small variant="secondary" icon="arrow-down" title="Move down" onPress={() => workout.moveExercise(ex.key, 1)} /> : null}
          <Btn small variant="danger" icon="trash-outline" title="Remove" onPress={() => workout.removeExercise(ex.key)} />
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        {kind !== 'cardio' ? (
          <Chip icon="timer-outline" label={`Rest: ${ex.rest ? clock(ex.rest) : 'OFF'}`} active={ex.rest > 0} onPress={() => setRestPicker(true)} />
        ) : null}
        <Chip icon="document-text-outline" label="Note" active={showNote} onPress={() => setShowNote((v) => !v)} />
        {kind === 'weight_reps' && info.loading ? <Chip icon="disc-outline" label="Plates" onPress={() => setPlates(true)} /> : null}
        {kind === 'weight_reps' ? (
          <View style={{ marginLeft: 'auto' }}>
            <UnitToggle value={ex.unit} onChange={(u) => workout.setUnit(ex.key, u)} />
          </View>
        ) : null}
      </View>

      {showNote ? (
        <TextInput
          value={ex.note}
          onChangeText={(t) => workout.setNote(ex.key, t)}
          placeholder="Add a note"
          placeholderTextColor={c.muted}
          multiline
          style={{ color: c.text, fontSize: 15, backgroundColor: c.surface, borderRadius: 10, padding: 10 }}
        />
      ) : null}

      {/* Table header (cardio rows carry their own labels) */}
      {kind === 'cardio' ? null : (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
        <Label style={{ width: 36, textAlign: 'center' }}>Set</Label>
        <Label style={{ flex: 1.2 }}>Previous</Label>
        {kind === 'weight_reps' ? (
          <>
            <Label style={{ flex: 1, textAlign: 'center' }}>{ex.unit}</Label>
            <Label style={{ flex: 1, textAlign: 'center' }}>Reps</Label>
          </>
        ) : (
          <Label style={{ flex: 2, textAlign: 'center' }}>{kind === 'time' ? 'Time' : 'Reps'}</Label>
        )}
        <View style={{ width: 44, alignItems: 'center' }}>
          <Ionicons name="checkmark" size={16} color={c.muted} />
        </View>
      </View>
      )}

      {ex.sets.map((s, i) => (
        <SetRow
          key={i}
          ex={ex}
          index={i}
          set={s}
          prevLabel={prev[i] ? setLabel(kind, prev[i], ex.unit, du) : '–'}
          onCopyPrev={prev[i] ? () => workout.updateSet(ex.key, i, { ...prev[i] }) : undefined}
          timerLeft={timer?.setIndex === i ? Math.min(s.seconds ?? Infinity, Math.max(0, (timer.endsAt - now) / 1000)) : null}
        />
      ))}

      <Btn title={kind === 'cardio' ? 'Add another entry' : 'Add set'} icon="add" variant="secondary" small onPress={() => workout.addSet(ex.key)} />
      <Muted style={{ fontSize: 12, textAlign: 'center' }}>Hold a set number to remove that set. Tap a previous value to copy it.</Muted>
      {info.loading ? (
        <PlateSheet visible={plates} onClose={() => setPlates(false)} exercise={info} unit={ex.unit} sets={ex.sets} />
      ) : null}
      <RestPicker
        visible={restPicker}
        value={ex.rest}
        title={displayName(info)}
        onClose={() => setRestPicker(false)}
        onSave={(s) => workout.setRest(ex.key, s)}
      />
    </View>
  );
}

function SetRow({
  ex,
  index,
  set,
  prevLabel,
  onCopyPrev,
  timerLeft,
}: {
  ex: ActiveExercise;
  index: number;
  set: ActiveSet;
  prevLabel: string;
  onCopyPrev?: () => void;
  timerLeft: number | null;
}) {
  const { data } = useStore();
  const c = useColors();
  const kind = findExercise(data, ex.exerciseId).kind;
  const unit = ex.unit;
  const update = (patch: Partial<ActiveSet>) => workout.updateSet(ex.key, index, patch);

  if (kind === 'cardio') {
    return <CardioRow ex={ex} index={index} set={set} prevLabel={prevLabel} onCopyPrev={onCopyPrev} update={update} />;
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 4,
        borderRadius: 12,
        backgroundColor: set.done ? c.goodSoft : 'transparent',
      }}>
      <Pressable
        onLongPress={() => workout.removeSet(ex.key, index)}
        accessibilityLabel={`Set ${index + 1}. Hold to remove.`}
        style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontWeight: '700' }}>{index + 1}</T>
      </Pressable>

      <Pressable style={{ flex: 1.2 }} onPress={onCopyPrev} disabled={!onCopyPrev}>
        <Muted numberOfLines={1} style={{ fontSize: 13 }}>
          {prevLabel}
        </Muted>
      </Pressable>

      {kind === 'weight_reps' ? (
        <>
          <SetInput
            accessibilityLabel={`Set ${index + 1} weight`}
            mode="decimal"
            done={set.done}
            value={set.weight == null ? null : Number(num(toDisplay(set.weight, unit)))}
            onChange={(v) => update({ weight: v == null ? null : fromDisplay(v, unit) })}
            placeholder="0"
          />
          <SetInput
            accessibilityLabel={`Set ${index + 1} reps`}
            mode="integer"
            done={set.done}
            value={set.reps}
            onChange={(v) => update({ reps: v })}
            placeholder="0"
          />
        </>
      ) : kind === 'reps' ? (
        <View style={{ flex: 2, flexDirection: 'row' }}>
          <SetInput
            accessibilityLabel={`Set ${index + 1} reps`}
            mode="integer"
            done={set.done}
            value={set.reps}
            onChange={(v) => update({ reps: v })}
            placeholder="0"
          />
        </View>
      ) : (
        <View style={{ flex: 2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <IconBtn
            name={timerLeft != null ? 'stop-circle' : 'play-circle'}
            size={30}
            color={c.accent}
            label={timerLeft != null ? 'Stop timer' : 'Start timer'}
            onPress={() => (timerLeft != null ? workout.stopSetTimer() : workout.startSetTimer(ex.key, index))}
          />
          {timerLeft != null ? (
            <Text
              style={{ flex: 1, textAlign: 'center', color: c.accent, fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
              {clock(timerLeft)}
            </Text>
          ) : (
            <SetInput
              accessibilityLabel={`Set ${index + 1} time`}
              mode="clock"
              done={set.done}
              value={set.seconds}
              onChange={(v) => update({ seconds: v })}
              placeholder="0:00"
            />
          )}
        </View>
      )}

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done }}
        accessibilityLabel={`Set ${index + 1} done`}
        onPress={() => workout.toggleDone(ex.key, index)}
        style={{
          width: 44,
          height: 36,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: set.done ? c.good : c.surface2,
        }}>
        <Ionicons name="checkmark" size={22} color={set.done ? c.onGood : c.muted} />
      </Pressable>
    </View>
  );
}

function CardioRow({
  ex,
  index,
  set,
  prevLabel,
  onCopyPrev,
  update,
}: {
  ex: ActiveExercise;
  index: number;
  set: ActiveSet;
  prevLabel: string;
  onCopyPrev?: () => void;
  update: (patch: Partial<ActiveSet>) => void;
}) {
  const { data } = useStore();
  const c = useColors();
  const info = findExercise(data, ex.exerciseId);
  const du = data.distanceUnit ?? 'km';
  const field = (label: string, input: React.ReactNode) => (
    <View style={{ flex: 1, gap: 4 }}>
      <Label style={{ textAlign: 'center', fontSize: 11 }}>{label}</Label>
      <View style={{ flexDirection: 'row' }}>{input}</View>
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 8, padding: 6, borderRadius: 12, backgroundColor: set.done ? c.goodSoft : c.surface }}>
      <Pressable
        onLongPress={() => workout.removeSet(ex.key, index)}
        accessibilityLabel={`Entry ${index + 1}. Hold to remove.`}
        style={{ width: 36, height: 36, borderRadius: 8, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
        <T style={{ fontWeight: '700' }}>{index + 1}</T>
      </Pressable>
      <View style={{ flex: 1, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {field(
            'Minutes',
            <SetInput
              accessibilityLabel="Minutes"
              mode="decimal"
              done={set.done}
              value={set.seconds == null ? null : Number(num(set.seconds / 60))}
              onChange={(v) => update({ seconds: v == null ? null : Math.round(v * 60) })}
              placeholder="0"
            />,
          )}
          {field(
            du,
            <SetInput
              accessibilityLabel={`Distance in ${du}`}
              mode="decimal"
              done={set.done}
              value={set.distance == null ? null : Number(num(distToDisplay(set.distance, du)))}
              onChange={(v) => update({ distance: v == null ? null : distFromDisplay(v, du) })}
              placeholder="–"
            />,
          )}
        </View>
        {info.treadmill ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {field(
              speedLabel(du),
              <SetInput
                accessibilityLabel={`Speed in ${speedLabel(du)}`}
                mode="decimal"
                done={set.done}
                value={set.speed == null ? null : Number(num(distToDisplay(set.speed, du)))}
                onChange={(v) => update({ speed: v == null ? null : distFromDisplay(v, du) })}
                placeholder="–"
              />,
            )}
            {field(
              'Incline %',
              <SetInput
                accessibilityLabel="Incline in percent"
                mode="decimal"
                done={set.done}
                value={set.incline ?? null}
                onChange={(v) => update({ incline: v })}
                placeholder="–"
              />,
            )}
          </View>
        ) : null}
        <Pressable onPress={onCopyPrev} disabled={!onCopyPrev}>
          <Muted style={{ fontSize: 12 }} numberOfLines={1}>
            Last time: {prevLabel}
          </Muted>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done }}
        accessibilityLabel={`Entry ${index + 1} done`}
        onPress={() => workout.toggleDone(ex.key, index)}
        style={{
          width: 44,
          height: 36,
          marginTop: 18,
          borderRadius: 8,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: set.done ? c.good : c.surface2,
        }}>
        <Ionicons name="checkmark" size={22} color={set.done ? c.onGood : c.muted} />
      </Pressable>
    </View>
  );
}
