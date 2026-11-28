import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LineChart } from '@/components/charts';
import { Btn, Card, Chip, ExerciseBadge, H2, Muted, Stat, T } from '@/components/ui';
import { confirm, notify } from '@/lib/confirm';
import { displayName, kindLabel } from '@/lib/exercises';
import { dayLabel, distToDisplay, num, setLabel, shortDate, toDisplay } from '@/lib/format';
import { deleteCustomExercise, findExercise, isExerciseUsed, preferredUnit, useStore } from '@/lib/store';
import { exerciseHistory, formatMetric, metricsFor } from '@/lib/stats';
import { useColors } from '@/lib/theme';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const info = findExercise(data, id);
  const unit = preferredUnit(data, id);
  const du = data.distanceUnit ?? 'km';
  const metrics = metricsFor(info.kind);
  const [metricKey, setMetricKey] = useState(metrics[0].key);
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0];
  const history = exerciseHistory(data.workouts, id);
  const points = history.map((p) => ({
    x: p.date,
    y: metric.isWeight
      ? toDisplay(p[metric.key], unit)
      : metric.isDistance || metric.isSpeed
        ? distToDisplay(p[metric.key], du)
        : metric.isMinutes
          ? p[metric.key] / 60
          : p[metric.key],
  }));
  const best = (k: (typeof metrics)[number]) => (history.length ? Math.max(...history.map((p) => p[k.key])) : 0);
  const first = history[0];
  const last = history[history.length - 1];
  const change = first && last && history.length > 1 ? last[metric.key] - first[metric.key] : null;

  return (
    <>
      <Stack.Screen options={{ title: displayName(info) }} />
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 + insets.bottom }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <ExerciseBadge name={info.name} muscle={info.muscle} size={56} />
          <View style={{ flex: 1, gap: 2 }}>
            <T style={{ fontSize: 22, fontWeight: '800' }}>{displayName(info)}</T>
            <Muted>
              {[info.muscle, info.equipment, info.kind === 'cardio' ? null : kindLabel(info.kind)].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ')}
            </Muted>
          </View>
        </View>

        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat label="Sessions" value={String(history.length)} />
            {metrics.slice(0, 2).map((m) => (
              <Stat key={m.key} label={m.key === 'oneRepMax' ? 'Best est. 1RM' : `Best ${m.label.toLowerCase()}`} value={history.length ? formatMetric(m, best(m), unit, du) : '–'} />
            ))}
          </View>
        </Card>

        <View style={{ gap: 10 }}>
          <H2>Progress</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {metrics.map((m) => (
              <Chip key={m.key} label={m.label} active={m.key === metric.key} onPress={() => setMetricKey(m.key)} />
            ))}
          </View>
          <Card style={{ paddingHorizontal: 8 }}>
            {change != null ? (
              <Muted style={{ paddingHorizontal: 8 }}>
                {metric.label}: {formatMetric(metric, last[metric.key], unit, du)}
                {'  '}
                <Muted style={{ color: change >= 0 ? c.good : c.danger, fontWeight: '700' }}>
                  {change >= 0 ? '▲' : '▼'} {formatMetric(metric, Math.abs(change), unit, du)} since {shortDate(first.date)}
                </Muted>
              </Muted>
            ) : null}
            <LineChart
              points={points}
              formatX={shortDate}
              formatY={(v) => (metric.isMinutes ? `${num(v)}m` : metric.isTime ? formatMetric(metric, v, unit) : num(v))}
            />
          </Card>
          {metric.key === 'oneRepMax' ? (
            <Muted style={{ fontSize: 12 }}>
              Est. 1RM is the most you could likely lift once, worked out from your best set each session (Epley formula).
            </Muted>
          ) : null}
        </View>

        <View style={{ gap: 10 }}>
          <H2>History</H2>
          {history.length === 0 ? <Muted>You haven't logged this exercise yet.</Muted> : null}
          {[...history].reverse().map((p) => (
            <Pressable key={p.workoutId} onPress={() => router.push(`/history/${p.workoutId}`)}>
              <Card style={{ gap: 6 }}>
                <T style={{ fontWeight: '700' }}>{dayLabel(p.date)}</T>
                {p.sets.map((s, i) => (
                  <View key={i} style={{ flexDirection: 'row' }}>
                    <Muted style={{ width: 28 }}>{i + 1}</Muted>
                    <T style={{ fontVariant: ['tabular-nums'] }}>{setLabel(info.kind, s, unit, du)}</T>
                  </View>
                ))}
              </Card>
            </Pressable>
          ))}
        </View>

        {info.custom ? (
          <Btn
            title="Delete custom exercise"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (isExerciseUsed(data, info.id)) {
                notify('Exercise in use', 'Remove it from your routines and history before deleting it.');
                return;
              }
              if (await confirm('Delete exercise?', `"${info.name}" will be removed from your library.`, 'Delete', true)) {
                deleteCustomExercise(info.id);
                router.back();
              }
            }}
          />
        ) : null}
      </ScrollView>
    </>
  );
}
