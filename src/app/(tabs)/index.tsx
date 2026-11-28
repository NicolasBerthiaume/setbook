import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { TabScreen } from '@/components/screen';
import { Btn, Card, Empty, H2, Icon, IconBtn, Muted, T } from '@/components/ui';
import { useNow } from '@/components/workout-clock';
import { confirm } from '@/lib/confirm';
import { displayName } from '@/lib/exercises';
import { clock } from '@/lib/format';
import {
  addSampleRoutines,
  deleteRoutine,
  discardWorkout,
  duplicateRoutine,
  findExercise,
  getState,
  moveRoutine,
  startWorkout,
  useStore,
} from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { Routine } from '@/lib/types';

async function begin(routineId: string | null) {
  const { active } = getState();
  if (active) {
    const ok = await confirm(
      'Workout in progress',
      `You already have "${active.name}" running. Discard it and start a new one?`,
      'Discard and start',
      true,
    );
    if (!ok) return;
    discardWorkout();
  }
  startWorkout(routineId);
  router.push('/workout');
}

export default function WorkoutTab() {
  const { data, active } = useStore();
  const c = useColors();
  const now = useNow(!!active, 1000);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  return (
    <TabScreen title="Workout" action={<IconBtn name="settings-outline" onPress={() => router.push('/settings')} label="Settings" />}>
      {active ? (
        <Pressable onPress={() => router.push('/workout')}>
          <Card style={{ backgroundColor: c.accentSoft, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="flash" color={c.accent} />
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '700' }}>{active.name}</T>
              <Muted>In progress · {clock((now - active.startedAt) / 1000)}</Muted>
            </View>
            <T style={{ color: c.accent, fontWeight: '700' }}>Resume</T>
          </Card>
        </Pressable>
      ) : null}

      <Btn title="Start empty workout" icon="add" variant="secondary" onPress={() => begin(null)} />

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
        <H2>Routines</H2>
        <Btn title="New routine" icon="create-outline" small variant="ghost" onPress={() => router.push('/routine/new')} />
      </View>

      {data.routines.length === 0 ? (
        <Empty
          icon="clipboard-outline"
          title="No routines yet"
          body="A routine is a saved list of exercises with your target sets, weights and rest times. Build your own, or start from four examples you can edit.">
          <Btn title="Create a routine" onPress={() => router.push('/routine/new')} />
          <Btn title="Add example routines" variant="secondary" onPress={addSampleRoutines} />
        </Empty>
      ) : (
        data.routines.map((r, i) => (
          <RoutineCard
            key={r.id}
            routine={r}
            menuOpen={menuFor === r.id}
            onMenu={() => setMenuFor(menuFor === r.id ? null : r.id)}
            first={i === 0}
            last={i === data.routines.length - 1}
          />
        ))
      )}
    </TabScreen>
  );
}

function RoutineCard({
  routine,
  menuOpen,
  onMenu,
  first,
  last,
}: {
  routine: Routine;
  menuOpen: boolean;
  onMenu: () => void;
  first: boolean;
  last: boolean;
}) {
  const { data } = useStore();
  const c = useColors();
  const names = routine.exercises.map((e) => displayName(findExercise(data, e.exerciseId))).join(', ');
  const sets = routine.exercises.reduce((a, e) => a + e.sets.length, 0);
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T style={{ fontSize: 19, fontWeight: '700' }}>{routine.name}</T>
          <Muted numberOfLines={2}>{names || 'No exercises yet'}</Muted>
          <Muted style={{ fontSize: 12 }}>
            {routine.exercises.length} exercises · {sets} sets
          </Muted>
        </View>
        <IconBtn name="ellipsis-horizontal" onPress={onMenu} label={`More options for ${routine.name}`} />
      </View>
      {menuOpen ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}>
          <Btn small variant="secondary" icon="create-outline" title="Edit" onPress={() => router.push(`/routine/${routine.id}`)} />
          <Btn small variant="secondary" icon="copy-outline" title="Duplicate" onPress={() => duplicateRoutine(routine.id)} />
          {!first ? <Btn small variant="secondary" icon="arrow-up" title="Up" onPress={() => moveRoutine(routine.id, -1)} /> : null}
          {!last ? <Btn small variant="secondary" icon="arrow-down" title="Down" onPress={() => moveRoutine(routine.id, 1)} /> : null}
          <Btn
            small
            variant="danger"
            icon="trash-outline"
            title="Delete"
            onPress={async () => {
              if (await confirm('Delete routine?', `"${routine.name}" will be removed. Your workout history stays.`, 'Delete', true))
                deleteRoutine(routine.id);
            }}
          />
        </View>
      ) : null}
      <Btn title="Start routine" onPress={() => begin(routine.id)} />
    </Card>
  );
}
