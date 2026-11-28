import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { BarChart, Sparkline } from '@/components/charts';
import { TabScreen } from '@/components/screen';
import { Btn, Card, Chip, Empty, ExerciseBadge, H2, Muted, Stat, T } from '@/components/ui';
import { displayName } from '@/lib/exercises';
import { bigNumber, num, shortDate, toDisplay } from '@/lib/format';
import { findExercise, loadExampleHistory, preferredUnit, useStore } from '@/lib/store';
import { exerciseHistory, weekStart, weeklyTotals } from '@/lib/stats';
import { useColors } from '@/lib/theme';

type WeekMetric = 'workouts' | 'volume' | 'minutes';

export default function ProgressTab() {
  const { data } = useStore();
  const c = useColors();
  const [weekMetric, setWeekMetric] = useState<WeekMetric>('workouts');
  const weeks = useMemo(() => weeklyTotals(data.workouts, 12), [data.workouts]);

  const thisWeek = weeks[weeks.length - 1];
  const last30 = data.workouts.filter((w) => w.startedAt > Date.now() - 30 * 86400000);

  // Weeks in a row (ending this week or last week) with at least one workout.
  const streak = useMemo(() => {
    const active = new Set(data.workouts.map((w) => weekStart(w.startedAt)));
    let n = 0;
    const d = new Date(weekStart(Date.now()));
    if (!active.has(d.getTime())) d.setDate(d.getDate() - 7);
    while (active.has(d.getTime())) {
      n++;
      d.setDate(d.getDate() - 7);
    }
    return n;
  }, [data.workouts]);

  const lifts = useMemo(() => {
    const ids = new Map<string, number>();
    for (const w of data.workouts) for (const e of w.exercises) ids.set(e.exerciseId, (ids.get(e.exerciseId) ?? 0) + 1);
    return [...ids.entries()]
      .map(([id, n]) => ({ info: findExercise(data, id), n }))
      .filter((x) => x.info.kind === 'weight_reps')
      .sort((a, b) => b.n - a.n)
      .slice(0, 8)
      .map(({ info }) => {
        const h = exerciseHistory(data.workouts, info.id).slice(-12);
        return { info, history: h };
      });
  }, [data]);

  if (!data.workouts.length) {
    return (
      <TabScreen title="Progress">
        <Empty
          icon="trending-up"
          title="Your charts live here"
          body="After a few workouts you'll see weekly training, your top lifts and how your estimated max is moving. Load example workouts to preview it.">
          <Btn title="Load example workouts" variant="secondary" onPress={loadExampleHistory} />
        </Empty>
      </TabScreen>
    );
  }

  const bars = weeks.map((w) => ({
    label: shortDate(w.start),
    value: weekMetric === 'workouts' ? w.workouts : weekMetric === 'volume' ? toDisplay(w.volume, data.unit) : w.seconds / 60,
  }));

  return (
    <TabScreen title="Progress">
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="This week" value={`${thisWeek.workouts} workout${thisWeek.workouts === 1 ? '' : 's'}`} />
          <Stat label="Last 30 days" value={String(last30.length)} />
          <Stat label="Week streak" value={String(streak)} accent />
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        <H2>Last 12 weeks</H2>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Workouts" active={weekMetric === 'workouts'} onPress={() => setWeekMetric('workouts')} />
          <Chip label="Volume" active={weekMetric === 'volume'} onPress={() => setWeekMetric('volume')} />
          <Chip label="Minutes" active={weekMetric === 'minutes'} onPress={() => setWeekMetric('minutes')} />
        </View>
        <Card style={{ paddingHorizontal: 8 }}>
          <BarChart
            bars={bars}
            formatY={(v) => (weekMetric === 'volume' ? (v >= 1000 ? `${num(v / 1000)}k` : num(v)) : num(v))}
          />
          <Muted style={{ paddingHorizontal: 8, fontSize: 12 }}>
            {weekMetric === 'workouts'
              ? 'Workouts per week. The bright bar is this week.'
              : weekMetric === 'volume'
                ? `Weight × reps lifted per week, in ${data.unit}.`
                : 'Minutes trained per week.'}
          </Muted>
        </Card>
      </View>

      <View style={{ gap: 10 }}>
        <H2>Top lifts</H2>
        <Muted>Estimated 1-rep max over your last 12 sessions. Tap one for full charts.</Muted>
        {lifts.map(({ info, history }) => {
          const first = history[0];
          const last = history[history.length - 1];
          const diff = last.oneRepMax - first.oneRepMax;
          const unit = preferredUnit(data, info.id);
          return (
            <Pressable key={info.id} onPress={() => router.push(`/exercise/${info.id}`)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <ExerciseBadge name={info.name} muscle={info.muscle} size={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T style={{ fontWeight: '600' }} numberOfLines={1}>
                    {displayName(info)}
                  </T>
                  <Muted style={{ fontSize: 13 }}>
                    {bigNumber(toDisplay(last.oneRepMax, unit))} {unit}
                    {history.length > 1 ? (
                      <Muted style={{ fontSize: 13, color: diff >= 0 ? c.good : c.danger, fontWeight: '700' }}>
                        {'  '}
                        {diff >= 0 ? '+' : '−'}
                        {num(Math.abs(toDisplay(diff, unit)))}
                      </Muted>
                    ) : null}
                  </Muted>
                </View>
                <Sparkline values={history.map((h) => h.oneRepMax)} />
              </Card>
            </Pressable>
          );
        })}
      </View>
    </TabScreen>
  );
}
