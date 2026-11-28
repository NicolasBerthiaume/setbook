import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { displayName } from '@/lib/exercises';
import { fromDisplay, num, toDisplay } from '@/lib/format';
import { loadPlates, plateSummary } from '@/lib/plates';
import { ALL_PLATES, plateBaseKg, platesFor, setPlateBase, togglePlate, useStore } from '@/lib/store';
import { useColors } from '@/lib/theme';
import type { ActiveSet, Exercise, Unit } from '@/lib/types';
import { SetInput } from './set-input';
import { Chip, H2, IconBtn, Label, Muted, T } from './ui';

const BARS: Record<Unit, { label: string; w: number }[]> = {
  lbs: [
    { label: 'Standard', w: 45 },
    { label: 'Short', w: 33 },
    { label: 'Light', w: 35 },
    { label: 'EZ curl', w: 25 },
  ],
  kg: [
    { label: 'Olympic', w: 20 },
    { label: 'Women’s', w: 15 },
    { label: 'Technique', w: 10 },
    { label: 'EZ curl', w: 10 },
  ],
};

/** Bottom sheet that shows which plates to put on each side for a set's weight. */
export function PlateSheet({
  visible,
  onClose,
  exercise,
  unit,
  sets,
}: {
  visible: boolean;
  onClose: () => void;
  exercise: Exercise;
  unit: Unit;
  sets: ActiveSet[];
}) {
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const firstOpen = Math.max(0, sets.findIndex((s) => !s.done));
  const [setIndex, setSetIndex] = useState(firstOpen);
  const [custom, setCustom] = useState<number | null>(null);

  useEffect(() => {
    if (visible) {
      setSetIndex(firstOpen);
      setCustom(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const isBar = exercise.loading === 'barbell';
  const base = Number(num(toDisplay(plateBaseKg(data, exercise, unit), unit)));
  const setWeight = sets[setIndex]?.weight;
  const target = custom ?? (setWeight != null ? Number(num(toDisplay(setWeight, unit))) : null);
  const plates = platesFor(data, unit);
  const result = target != null ? loadPlates(target, base, plates) : null;
  const maxPlate = Math.max(...ALL_PLATES[unit]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#0008' }} onPress={onClose} accessibilityLabel="Close plate calculator" />
      <View
        style={{
          backgroundColor: c.surface,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          paddingBottom: 16 + insets.bottom,
          maxHeight: '85%',
        }}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <H2>Plate calculator</H2>
              <Muted numberOfLines={1}>{displayName(exercise)}</Muted>
            </View>
            <IconBtn name="close" onPress={onClose} label="Close" />
          </View>

          {sets.length > 1 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {sets.map((s, i) => (
                <Chip
                  key={i}
                  label={`Set ${i + 1}`}
                  active={custom == null && i === setIndex}
                  onPress={() => {
                    setSetIndex(i);
                    setCustom(null);
                  }}
                />
              ))}
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Label>Target ({unit})</Label>
            <View style={{ width: 120, flexDirection: 'row' }}>
              <SetInput
                accessibilityLabel="Target weight"
                mode="decimal"
                value={target}
                onChange={(v) => setCustom(v)}
                placeholder="0"
              />
            </View>
          </View>

          {/* The bar, one side */}
          <View style={{ height: 130, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <View style={{ width: 70, height: 14, backgroundColor: c.muted, borderRadius: 3, justifyContent: 'center' }}>
              <Text style={{ color: c.bg, fontSize: 11, fontWeight: '800', textAlign: 'center' }}>{num(base)}</Text>
            </View>
            <View style={{ width: 8, height: 30, backgroundColor: c.muted, borderRadius: 2 }} />
            {result?.perSide.map((p, i) => {
              const h = 40 + 80 * Math.sqrt(p / maxPlate);
              return (
                <View
                  key={i}
                  style={{
                    width: p >= maxPlate / 4 ? 30 : 22,
                    height: h,
                    marginLeft: 2,
                    backgroundColor: c.accent,
                    borderRadius: 4,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ color: c.onAccent, fontSize: 11, fontWeight: '800' }} numberOfLines={1} adjustsFontSizeToFit>
                    {String(p)}
                  </Text>
                </View>
              );
            })}
            <View style={{ width: 22, height: 14, backgroundColor: c.muted, borderTopRightRadius: 3, borderBottomRightRadius: 3, marginLeft: 2 }} />
          </View>

          <View style={{ backgroundColor: c.surface2, borderRadius: 12, padding: 12, gap: 4 }}>
            {target == null ? (
              <T>Enter a weight on the set first, or type a target above.</T>
            ) : result!.belowBase ? (
              <T>
                {num(target)} {unit} is lighter than the {isBar ? 'bar' : 'starting weight'} ({num(base)} {unit}).
              </T>
            ) : (
              <>
                <T style={{ fontWeight: '700', fontSize: 18 }}>
                  {result!.perSide.length ? `Each side: ${plateSummary(result!.perSide)}` : `Just the ${isBar ? 'bar' : 'machine'}`}
                </T>
                {Math.abs(result!.diff) > 0.001 ? (
                  <Muted style={{ color: c.gold }}>
                    {num(target)} {unit} can't be loaded exactly with your plates. Closest: {num(result!.loaded)} {unit} (
                    {num(result!.diff)} {unit} short).
                  </Muted>
                ) : (
                  <Muted>
                    {num(base)} {unit} {isBar ? 'bar' : 'start'} + 2 × {num((target - base) / 2)} {unit} = {num(target)} {unit}
                  </Muted>
                )}
              </>
            )}
          </View>

          <Label>{isBar ? `Bar (${unit})` : `Machine starting weight (${unit})`}</Label>
          {isBar ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {BARS[unit].map((b) => (
                <Chip
                  key={b.label}
                  label={`${b.label} ${b.w}`}
                  active={Math.abs(base - b.w) < 0.05}
                  onPress={() => setPlateBase(exercise.id, fromDisplay(b.w, unit))}
                />
              ))}
            </View>
          ) : (
            <View style={{ gap: 6 }}>
              <View style={{ width: 120, flexDirection: 'row' }}>
                <SetInput
                  accessibilityLabel="Machine starting weight"
                  mode="decimal"
                  value={base}
                  onChange={(v) => setPlateBase(exercise.id, fromDisplay(v ?? 0, unit))}
                  placeholder="0"
                />
              </View>
              <Muted style={{ fontSize: 12 }}>
                Leave at 0 to count only the plates. Set it to the sled's weight if you count the machine too.
              </Muted>
            </View>
          )}

          <Label>Plates you have ({unit})</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {ALL_PLATES[unit].map((p) => (
              <Chip key={p} label={String(p)} active={plates.includes(p)} onPress={() => togglePlate(unit, p)} />
            ))}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
