import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { MUSCLE_COLORS, useColors } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color?: string }) {
  const c = useColors();
  return <Ionicons name={name} size={size} color={color ?? c.text} />;
}

type TextProps = { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number };

export function T({ children, style, numberOfLines }: TextProps) {
  const c = useColors();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: c.text, fontSize: 16 }, style]}>
      {children}
    </Text>
  );
}

export function Muted({ children, style, numberOfLines }: TextProps) {
  const c = useColors();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: c.muted, fontSize: 14 }, style]}>
      {children}
    </Text>
  );
}

export function H1({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.text, fontSize: 32, fontWeight: '800', letterSpacing: -0.5 }}>{children}</Text>;
}

export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return <Text style={[{ color: c.text, fontSize: 20, fontWeight: '700' }, style]}>{children}</Text>;
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return (
    <Text style={[{ color: c.muted, fontSize: 12, fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase' }, style]}>
      {children}
    </Text>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10 }, style]}>{children}</View>;
}

type BtnProps = {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'good';
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function Btn({ title, onPress, icon, variant = 'primary', small, style, disabled }: BtnProps) {
  const c = useColors();
  const bg =
    variant === 'primary' ? c.accent : variant === 'good' ? c.good : variant === 'secondary' ? c.surface2 : 'transparent';
  const fg =
    variant === 'primary' ? c.onAccent : variant === 'good' ? c.onGood : variant === 'danger' ? c.danger : variant === 'ghost' ? c.accent : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        small && { paddingVertical: 8, paddingHorizontal: 12 },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: small ? 14 : 16, fontWeight: '600' }}>{title}</Text>
    </Pressable>
  );
}

export function IconBtn({ name, onPress, color, size = 22, label }: { name: IconName; onPress: () => void; color?: string; size?: number; label: string }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [{ padding: 6, borderRadius: 999, opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name={name} size={size} color={color ?? c.text} />
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? c.accent : c.surface2, opacity: pressed ? 0.75 : 1 },
      ]}>
      {icon ? <Ionicons name={icon} size={15} color={active ? c.onAccent : c.text} /> : null}
      <Text style={{ color: active ? c.onAccent : c.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** Round badge with the exercise's initials, tinted by muscle group. */
export function ExerciseBadge({ name, muscle, size = 40 }: { name: string; muscle: string; size?: number }) {
  const color = MUSCLE_COLORS[muscle] ?? MUSCLE_COLORS.Other;
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + '33',
        borderWidth: 1.5,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ color, fontWeight: '800', fontSize: size * 0.36 }}>{initials}</Text>
    </View>
  );
}

export function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Muted style={{ fontSize: 12 }}>{label}</Muted>
      <Text style={{ color: accent ? c.accent : c.text, fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
}

export function Empty({ icon, title, body, children }: { icon: IconName; title: string; body: string; children?: ReactNode }) {
  const c = useColors();
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
      <Ionicons name={icon} size={36} color={c.muted} />
      <T style={{ fontWeight: '700', fontSize: 17, textAlign: 'center' }}>{title}</T>
      <Muted style={{ textAlign: 'center', maxWidth: 300 }}>{body}</Muted>
      {children ? <View style={{ gap: 8, marginTop: 8, alignSelf: 'stretch' }}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
});

/** Small kg | lbs switch. Tapping either side picks that unit. */
export function UnitToggle({ value, onChange }: { value: 'kg' | 'lbs'; onChange: (u: 'kg' | 'lbs') => void }) {
  const c = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: 999, padding: 3 }}>
      {(['kg', 'lbs'] as const).map((u) => {
        const on = value === u;
        return (
          <Pressable
            key={u}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={u === 'kg' ? 'Kilograms' : 'Pounds'}
            onPress={() => onChange(u)}
            hitSlop={4}
            style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, backgroundColor: on ? c.accent : 'transparent' }}>
            <Text style={{ color: on ? c.onAccent : c.muted, fontSize: 14, fontWeight: '700' }}>{u}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
