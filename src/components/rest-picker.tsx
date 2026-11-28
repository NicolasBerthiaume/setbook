import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clock } from '@/lib/format';
import { useColors } from '@/lib/theme';
import { Btn, H2, Muted } from './ui';

const ITEM = 44;
const VISIBLE = 5;
const MINUTES = Array.from({ length: 16 }, (_, i) => i); // 0..15 min
const SECONDS = Array.from({ length: 12 }, (_, i) => i * 5); // 0..55 s, steps of 5

/** One scrolling column of a wheel picker. */
function Wheel({
  values,
  value,
  onChange,
  format,
  label,
}: {
  values: number[];
  value: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  label: string;
}) {
  const c = useColors();
  const ref = useRef<ScrollViewInstance>(null);
  const index = Math.max(0, values.indexOf(value));
  const pad = ((VISIBLE - 1) / 2) * ITEM;

  useEffect(() => {
    // Start on the current value without animating.
    const t = setTimeout(() => ref.current?.scrollTo({ y: index * ITEM, animated: false }), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(values.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ITEM)));
    if (values[i] !== value) onChange(values[i]);
  };

  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 6 }}>
      <Muted style={{ fontSize: 12, fontWeight: '700', letterSpacing: 0.8 }}>{label}</Muted>
      <View style={{ height: ITEM * VISIBLE, alignSelf: 'stretch' }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: pad,
            left: 0,
            right: 0,
            height: ITEM,
            borderRadius: 12,
            backgroundColor: c.accentSoft,
            borderWidth: 1.5,
            borderColor: c.accent,
          }}
        />
        <ScrollView
          ref={ref}
          contentOffset={{ x: 0, y: index * ITEM }}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM}
          decelerationRate="fast"
          onScroll={onScroll}
          scrollEventThrottle={16}
          nestedScrollEnabled
          contentContainerStyle={{ paddingVertical: pad }}>
          {values.map((v, i) => {
            const on = v === value;
            return (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityLabel={`${format(v)} ${label.toLowerCase()}`}
                accessibilityState={{ selected: on }}
                onPress={() => ref.current?.scrollTo({ y: i * ITEM, animated: true })}
                style={{ height: ITEM, alignItems: 'center', justifyContent: 'center' }}>
                <Text
                  style={{
                    color: on ? c.text : c.muted,
                    fontSize: on ? 26 : 20,
                    fontWeight: on ? '800' : '500',
                    fontVariant: ['tabular-nums'],
                    opacity: on ? 1 : Math.abs(i - index) > 1 ? 0.45 : 0.8,
                  }}>
                  {format(v)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

/** Bottom sheet with minute and second wheels for an exercise's rest time. 0 = rest off. */
export function RestPicker({
  visible,
  value,
  title,
  onClose,
  onSave,
}: {
  visible: boolean;
  value: number;
  title?: string;
  onClose: () => void;
  onSave: (seconds: number) => void;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const start = Math.round(value / 5) * 5;
  const [min, setMin] = useState(Math.min(15, Math.floor(start / 60)));
  const [sec, setSec] = useState(start % 60);

  useEffect(() => {
    if (visible) {
      setMin(Math.min(15, Math.floor(start / 60)));
      setSec(start % 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const total = min * 60 + sec;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#0008' }} onPress={onClose} accessibilityLabel="Close rest picker" />
      <View
        style={{
          backgroundColor: c.surface,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          padding: 16,
          paddingBottom: 16 + insets.bottom,
          gap: 14,
        }}>
        <View style={{ gap: 2 }}>
          <H2>Rest between sets</H2>
          {title ? <Muted numberOfLines={1}>{title}</Muted> : null}
        </View>

        {visible ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <Wheel values={MINUTES} value={min} onChange={setMin} format={String} label="MIN" />
            <View style={{ height: ITEM * VISIBLE, justifyContent: 'center' }}>
              <Text style={{ color: c.muted, fontSize: 26, fontWeight: '800' }}>:</Text>
            </View>
            <Wheel values={SECONDS} value={sec} onChange={setSec} format={(v) => String(v).padStart(2, '0')} label="SEC" />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Btn
            variant="secondary"
            icon="close-circle-outline"
            title="Turn off"
            style={{ flex: 1 }}
            onPress={() => {
              onSave(0);
              onClose();
            }}
          />
          <Btn
            title={total ? `Set ${clock(total)}` : 'Set: off'}
            style={{ flex: 1.4 }}
            onPress={() => {
              onSave(total);
              onClose();
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
