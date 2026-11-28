import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { displayName, MUSCLES } from '@/lib/exercises';
import { allExercises, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { Exercise } from '@/lib/types';
import { Btn, Chip, ExerciseBadge, H2, IconBtn, Muted, T } from './ui';

export function useExerciseFilter() {
  const { data } = useStore();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<string | null>(null);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises(data).filter(
      (e) => (!muscle || e.muscle === muscle) && (!q || displayName(e).toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q)),
    );
  }, [data, query, muscle]);
  return { list, query, setQuery, muscle, setMuscle };
}

export function SearchBar({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const c = useColors();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: c.surface2,
        borderRadius: 12,
        paddingHorizontal: 12,
      }}>
      <Ionicons name="search" size={18} color={c.muted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search exercises"
        placeholderTextColor={c.muted}
        autoCorrect={false}
        style={{ flex: 1, color: c.text, fontSize: 16, paddingVertical: 11 }}
      />
      {value ? <IconBtn name="close-circle" size={18} color={c.muted} onPress={() => onChange('')} label="Clear search" /> : null}
    </View>
  );
}

export function MuscleChips({ value, onChange }: { value: string | null; onChange: (m: string | null) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      <Chip label="All" active={!value} onPress={() => onChange(null)} />
      {MUSCLES.map((m) => (
        <Chip key={m} label={m} active={value === m} onPress={() => onChange(value === m ? null : m)} />
      ))}
    </ScrollView>
  );
}

export function ExerciseRow({
  e,
  onPress,
  right,
}: {
  e: Exercise;
  onPress: () => void;
  right?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        opacity: pressed ? 0.7 : 1,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
      })}>
      <ExerciseBadge name={e.name} muscle={e.muscle} />
      <View style={{ flex: 1, gap: 2 }}>
        <T style={{ fontWeight: '600' }} numberOfLines={1}>
          {displayName(e)}
        </T>
        <Muted style={{ fontSize: 13 }}>
          {e.muscle}
          {e.custom ? ' · Custom' : ''}
        </Muted>
      </View>
      {right}
    </Pressable>
  );
}

/** Full-screen picker to choose one or more exercises. */
export function ExercisePicker({
  visible,
  onClose,
  onDone,
}: {
  visible: boolean;
  onClose: () => void;
  onDone: (ids: string[]) => void;
}) {
  const c = useColors();
  const { list, query, setQuery, muscle, setMuscle } = useExerciseFilter();
  const [picked, setPicked] = useState<string[]>([]);

  const close = () => {
    setPicked([]);
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top', 'bottom']}>
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconBtn name="close" onPress={close} label="Close" />
            <H2>Add exercises</H2>
            <View style={{ width: 34 }} />
          </View>
          <SearchBar value={query} onChange={setQuery} />
          <MuscleChips value={muscle} onChange={setMuscle} />
        </View>
        <FlatList
          data={list}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const on = picked.includes(item.id);
            return (
              <ExerciseRow
                e={item}
                onPress={() => setPicked((p) => (on ? p.filter((x) => x !== item.id) : [...p, item.id]))}
                right={<Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={on ? c.accent : c.muted} />}
              />
            );
          }}
          ListEmptyComponent={<Muted style={{ textAlign: 'center', marginTop: 24 }}>No exercises match. You can add your own in the Exercises tab.</Muted>}
        />
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: 24 }}>
          <Btn
            title={picked.length ? `Add ${picked.length} exercise${picked.length > 1 ? 's' : ''}` : 'Select exercises'}
            disabled={!picked.length}
            onPress={() => {
              onDone(picked);
              close();
            }}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}
