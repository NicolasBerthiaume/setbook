import { useEffect, useRef, useState } from 'react';
import { TextInput } from 'react-native';

import { clock, parseClock, parseNumber } from '@/lib/format';
import { useColors } from '@/lib/theme';

/**
 * Number box for a set. Keeps its own text while typing (so "62." works) and
 * reports parsed values upward. `display`/`parse` handle unit conversion.
 */
export function SetInput({
  value,
  onChange,
  mode,
  placeholder,
  done,
  accessibilityLabel,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  mode: 'decimal' | 'integer' | 'clock';
  placeholder?: string;
  done?: boolean;
  accessibilityLabel: string;
}) {
  const c = useColors();
  const fmt = (v: number | null) => (v == null ? '' : mode === 'clock' ? clock(v) : String(v));
  const [text, setText] = useState(fmt(value));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(fmt(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const parse = (t: string) => {
    if (mode === 'clock') return parseClock(t);
    const n = parseNumber(t);
    if (n == null) return null;
    return mode === 'integer' ? Math.round(n) : n;
  };

  return (
    <TextInput
      accessibilityLabel={accessibilityLabel}
      value={text}
      placeholder={placeholder}
      placeholderTextColor={c.muted}
      keyboardType={mode === 'integer' ? 'number-pad' : mode === 'clock' ? 'numbers-and-punctuation' : 'decimal-pad'}
      selectTextOnFocus
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        if (mode === 'clock') {
          const v = parse(text);
          onChange(v);
          setText(fmt(v));
        } else setText(fmt(value));
      }}
      onChangeText={(t) => {
        setText(t);
        if (mode !== 'clock') onChange(parse(t));
      }}
      style={{
        flex: 1,
        minWidth: 0,
        textAlign: 'center',
        fontSize: 17,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
        color: c.text,
        backgroundColor: done ? 'transparent' : c.surface2,
        borderRadius: 10,
        paddingVertical: 9,
      }}
    />
  );
}
