import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { TabScreen } from '@/components/screen';
import { Btn, Card, Empty, H2, Icon, Muted, T } from '@/components/ui';
import { displayName } from '@/lib/exercises';
import { bigNumber, dayLabel, duration, monthLabel, setLabel, toDisplay } from '@/lib/format';
import { findExercise, loadExampleHistory, useStore } from '@/lib/store';
import { oneRepMax, workoutVolume } from '@/lib/stats';
import { useColors } from '@/lib/theme';
import type { SetEntry, Workout } from '@/lib/types';

export default function HistoryTab() {
  const { data } = useStore();

  const groups: { month: string; items: Workout[] }[] = [];
  for (const w of data.workouts) {
    const m = monthLabel(w.startedAt);
    const g = groups[groups.length - 1];
    if (g && g.month === m) g.items.push(w);
    else groups.push({ month: m, items: [w] });
  }

  return (
    <TabScreen title="History">
      {data.workouts.length === 0 ? (
        <Empty icon="time-outline" title="No workouts logged" body="Finished workouts show up here with every set you did. Want to see how it looks first? Load eight weeks of example workouts. You can remove them in Settings.">
          <Btn title="Load example workouts" variant="secondary" onPress={loadExampleHistory} />
        </Empty>
      ) : null}
      {groups.map((g) => (
        <View key={g.month} style={{ gap: 10 }}>
          <H2 style={{ fontSize: 16 }}>
            {g.month} · {g.items.length} workout{g.items.length > 1 ? 's' : ''}
          </H2>
          {g.items.map((w) => (
            <WorkoutCard key={w.id} w={w} />
          ))}
        </View>
      ))}
    </TabScreen>
  );
}

function bestSet(sets: SetEntry[]) {
  return [...sets].sort(
    (a, b) =>
      oneRepMax(b.weight ?? 0, b.reps ?? 0) - oneRepMax(a.weight ?? 0, a.reps ?? 0) ||
      (b.reps ?? 0) - (a.reps ?? 0) ||
      (b.seconds ?? 0) - (a.seconds ?? 0),
  )[0];
}

function WorkoutCard({ w }: { w: Workout }) {
  const { data } = useStore();
  const c = useColors();
  return (
    <Pressable onPress={() => router.push(`/history/${w.id}`)}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <T style={{ fontSize: 18, fontWeight: '700' }}>
              {w.name}
              {w.example ? <Muted> · example</Muted> : null}
            </T>
            <Muted>{dayLabel(w.startedAt)}</Muted>
          </View>
          {w.records.length ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon name="trophy" size={16} color={c.gold} />
              <T style={{ color: c.gold, fontWeight: '700' }}>{w.records.length}</T>
            </View>
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Muted>
            <Icon name="time-outline" size={13} color={c.muted} /> {duration((w.endedAt - w.startedAt) / 1000)}
          </Muted>
          {workoutVolume(w) > 0 ? (
            <Muted>
              <Icon name="barbell-outline" size={13} color={c.muted} /> {bigNumber(toDisplay(workoutVolume(w), data.unit))} {data.unit}
            </Muted>
          ) : null}
        </View>
        <View style={{ gap: 4, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row' }}>
            <Muted style={{ flex: 1, fontSize: 12, fontWeight: '700' }}>EXERCISE</Muted>
            <Muted style={{ fontSize: 12, fontWeight: '700' }}>BEST SET</Muted>
          </View>
          {w.exercises.map((e, i) => {
            const info = findExercise(data, e.exerciseId);
            return (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <T style={{ flex: 1, fontSize: 15 }} numberOfLines={1}>
                  {e.sets.length} × {displayName(info)}
                </T>
                <T style={{ fontSize: 15 }}>{setLabel(info.kind, bestSet(e.sets), e.unit ?? data.unit, data.distanceUnit)}</T>
              </View>
            );
          })}
        </View>
      </Card>
    </Pressable>
  );
}
