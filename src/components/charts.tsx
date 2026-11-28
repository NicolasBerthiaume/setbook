import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useColors } from '@/lib/theme';
import { Muted } from './ui';

function niceScale(min: number, max: number, fromZero: boolean) {
  let lo = fromZero ? 0 : min;
  let hi = max;
  if (hi === lo) {
    hi = lo + 1;
    if (!fromZero) lo = Math.max(0, lo - 1);
  }
  const rough = (hi - lo) / 3;
  const mag = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= rough) ?? rough;
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = start; t <= end + step / 1000; t += step) ticks.push(Math.round(t * 1000) / 1000);
  return { lo: start, hi: end, ticks };
}

const H = 190;
const PAD = { l: 44, r: 14, t: 14, b: 26 };

export type Point = { x: number; y: number };

export function LineChart({
  points,
  formatY,
  formatX,
  emptyText = 'Log this at least twice to see a trend.',
}: {
  points: Point[];
  formatY: (v: number) => string;
  formatX: (v: number) => string;
  emptyText?: string;
}) {
  const c = useColors();
  const [w, setW] = useState(0);
  if (points.length < 2) {
    return (
      <View style={{ height: 120, alignItems: 'center', justifyContent: 'center' }}>
        <Muted>{emptyText}</Muted>
      </View>
    );
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs) === x0 ? x0 + 1 : Math.max(...xs);
  const { lo, hi, ticks } = niceScale(Math.min(...ys), Math.max(...ys), false);
  const sx = (x: number) => PAD.l + ((x - x0) / (x1 - x0)) * (w - PAD.l - PAD.r);
  const sy = (y: number) => PAD.t + (1 - (y - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${sx(x1).toFixed(1)},${sy(lo)} L${sx(x0).toFixed(1)},${sy(lo)} Z`;
  const last = points[points.length - 1];

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 ? (
        <Svg width={w} height={H}>
          {ticks.map((t) => (
            <Line key={'g' + t} x1={PAD.l} x2={w - PAD.r} y1={sy(t)} y2={sy(t)} stroke={c.line} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={'l' + t} x={PAD.l - 6} y={sy(t) + 4} fontSize={11} fill={c.muted} textAnchor="end">
              {formatY(t)}
            </SvgText>
          ))}
          <SvgText x={PAD.l} y={H - 6} fontSize={11} fill={c.muted} textAnchor="start">
            {formatX(x0)}
          </SvgText>
          <SvgText x={w - PAD.r} y={H - 6} fontSize={11} fill={c.muted} textAnchor="end">
            {formatX(x1)}
          </SvgText>
          <Path d={area} fill={c.accent} fillOpacity={0.12} />
          <Path d={line} stroke={c.accent} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {points.map((p, i) => (
            <Circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3} fill={c.accent} />
          ))}
          <Circle cx={sx(last.x)} cy={sy(last.y)} r={6} fill={c.bg} stroke={c.accent} strokeWidth={2.5} />
        </Svg>
      ) : null}
    </View>
  );
}

export function BarChart({
  bars,
  formatY,
  highlightLast = true,
}: {
  bars: { label: string; value: number }[];
  formatY: (v: number) => string;
  highlightLast?: boolean;
}) {
  const c = useColors();
  const [w, setW] = useState(0);
  const { hi, ticks } = niceScale(0, Math.max(1, ...bars.map((b) => b.value)), true);
  const innerW = w - PAD.l - PAD.r;
  const slot = innerW / Math.max(1, bars.length);
  const bw = Math.max(4, slot * 0.6);
  const sy = (y: number) => PAD.t + (1 - y / hi) * (H - PAD.t - PAD.b);
  const labelEvery = bars.length > 8 ? 3 : 1;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: H }}>
      {w > 0 ? (
        <Svg width={w} height={H}>
          {ticks.map((t) => (
            <Line key={'g' + t} x1={PAD.l} x2={w - PAD.r} y1={sy(t)} y2={sy(t)} stroke={c.line} strokeWidth={1} />
          ))}
          {ticks.map((t) => (
            <SvgText key={'l' + t} x={PAD.l - 6} y={sy(t) + 4} fontSize={11} fill={c.muted} textAnchor="end">
              {formatY(t)}
            </SvgText>
          ))}
          {bars.map((b, i) => {
            const x = PAD.l + slot * i + (slot - bw) / 2;
            const isLast = highlightLast && i === bars.length - 1;
            return (
              <Rect
                key={i}
                x={x}
                y={sy(b.value)}
                width={bw}
                height={Math.max(0, sy(0) - sy(b.value))}
                rx={3}
                fill={c.accent}
                fillOpacity={isLast ? 1 : 0.55}
              />
            );
          })}
          {bars.map((b, i) =>
            (bars.length - 1 - i) % labelEvery === 0 ? (
              <SvgText key={'x' + i} x={PAD.l + slot * i + slot / 2} y={H - 6} fontSize={11} fill={c.muted} textAnchor="middle">
                {b.label}
              </SvgText>
            ) : null,
          )}
        </Svg>
      ) : null}
    </View>
  );
}

/** Tiny trend line for list rows. */
export function Sparkline({ values, width = 72, height = 28 }: { values: number[]; width?: number; height?: number }) {
  const c = useColors();
  if (values.length < 2) return <View style={{ width, height }} />;
  const lo = Math.min(...values);
  const hi = Math.max(...values) === lo ? lo + 1 : Math.max(...values);
  const sx = (i: number) => 2 + (i / (values.length - 1)) * (width - 4);
  const sy = (v: number) => 2 + (1 - (v - lo) / (hi - lo)) * (height - 4);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join(' ');
  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={c.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={sx(values.length - 1)} cy={sy(values[values.length - 1])} r={3} fill={c.accent} />
    </Svg>
  );
}
