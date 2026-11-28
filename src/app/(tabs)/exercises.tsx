import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { ExerciseRow, MuscleChips, SearchBar, useExerciseFilter } from '@/components/exercise-list';
import { TabScreen } from '@/components/screen';
import { Btn, Card, Chip, H2, Label, Muted } from '@/components/ui';
import { notify } from '@/lib/confirm';
import { EQUIPMENT, kindLabel, MUSCLES } from '@/lib/exercises';
import { addCustomExercise, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { ExerciseKind } from '@/lib/types';

export default function ExercisesTab() {
  const { data } = useStore();
  const { list, query, setQuery, muscle, setMuscle } = useExerciseFilter();
  const [adding, setAdding] = useState(false);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of data.workouts) for (const e of new Set(w.exercises.map((x) => x.exerciseId))) m.set(e, (m.get(e) ?? 0) + 1);
    return m;
  }, [data.workouts]);

  return (
    <TabScreen
      title="Exercises"
      action={<Btn small variant="ghost" icon={adding ? 'close' : 'add'} title={adding ? 'Cancel' : 'Custom'} onPress={() => setAdding((v) => !v)} />}>
      {adding ? <CustomExerciseForm onDone={() => setAdding(false)} /> : null}
      <SearchBar value={query} onChange={setQuery} />
      <MuscleChips value={muscle} onChange={setMuscle} />
      <Muted>
        {list.length} exercise{list.length === 1 ? '' : 's'}
      </Muted>
      <View>
        {list.map((e) => {
          const n = counts.get(e.id);
          return (
            <ExerciseRow
              key={e.id}
              e={e}
              onPress={() => router.push(`/exercise/${e.id}`)}
              right={n ? <Muted style={{ fontSize: 13 }}>{n}×</Muted> : null}
            />
          );
        })}
      </View>
    </TabScreen>
  );
}

function CustomExerciseForm({ onDone }: { onDone: () => void }) {
  const c = useColors();
  const [name, setName] = useState('');
  const [muscle, setMuscle] = useState<string>('Chest');
  const [equipment, setEquipment] = useState<string>('Barbell');
  const [kind, setKind] = useState<ExerciseKind>('weight_reps');
  const [plateLoaded, setPlateLoaded] = useState(false);

  const save = () => {
    if (!name.trim()) {
      notify('Name the exercise', 'Type a name, like "Cable Kickback".');
      return;
    }
    const loading = kind !== 'weight_reps' ? undefined : equipment === 'Barbell' ? 'barbell' : plateLoaded ? 'plates' : undefined;
    const id = addCustomExercise({ name: name.trim(), muscle, equipment, kind, loading });
    onDone();
    router.push(`/exercise/${id}`);
  };

  return (
    <Card>
      <H2 style={{ fontSize: 17 }}>New custom exercise</H2>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Exercise name"
        placeholderTextColor={c.muted}
        style={{ color: c.text, fontSize: 16, backgroundColor: c.surface2, borderRadius: 10, padding: 12 }}
      />
      <Label>Muscle group</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {MUSCLES.map((m) => (
          <Chip key={m} label={m} active={muscle === m} onPress={() => setMuscle(m)} />
        ))}
      </View>
      <Label>Equipment</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {EQUIPMENT.map((m) => (
          <Chip key={m} label={m} active={equipment === m} onPress={() => setEquipment(m)} />
        ))}
      </View>
      <Label>Track by</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {(['weight_reps', 'reps', 'time', 'cardio'] as ExerciseKind[]).map((k) => (
          <Chip key={k} label={kindLabel(k)} active={kind === k} onPress={() => setKind(k)} />
        ))}
      </View>
      {kind === 'weight_reps' && equipment !== 'Barbell' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <Chip
            icon={plateLoaded ? 'checkbox' : 'square-outline'}
            label="Loaded with plates (plate calculator)"
            active={plateLoaded}
            onPress={() => setPlateLoaded((v) => !v)}
          />
        </View>
      ) : null}
      <Btn title="Save exercise" onPress={save} />
    </Card>
  );
}
