import { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Btn, Card, Chip, H2, Muted, T } from '@/components/ui';
import { confirm, notify } from '@/lib/confirm';
import { exportBackup, exportHistoryCsv, importBackupFile } from '@/lib/export';
import {
  addSampleRoutines,
  importJson,
  loadExampleHistory,
  removeExampleHistory,
  ALL_PLATES,
  platesFor,
  setDistanceUnit,
  setTheme,
  setUnit,
  togglePlate,
  useStore,
} from '@/lib/store';
import { BACKGROUND_IDS, BACKGROUNDS, buildColors, HIGHLIGHT_IDS, HIGHLIGHTS, useColors } from '@/lib/theme';

export default function Settings() {
  const { data } = useStore();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [importing, setImporting] = useState(false);
  const [importText, setImportText] = useState('');
  const examples = data.workouts.filter((w) => w.example).length;
  const bgId = data.theme?.background ?? 'black';
  const hlId = data.theme?.highlight ?? 'blue';
  const done = (title: string) => notify(title, 'Routines, custom exercises, workouts and settings from the backup were restored. Nothing you already had was removed.');
  const fail = (e: unknown) => notify('Could not import', e instanceof Error ? e.message : 'The file is not a valid backup.');

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 + insets.bottom }}>
      <Card>
        <H2 style={{ fontSize: 17 }}>Colors</H2>
        <Muted>Pick a background and a highlight. Green always means a set is done, so it doesn't change.</Muted>
        <Muted style={{ fontSize: 12, fontWeight: '700' }}>BACKGROUND</Muted>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {BACKGROUND_IDS.map((id) => {
            const b = BACKGROUNDS[id];
            const on = id === bgId;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${b.label} background`}
                onPress={() => setTheme({ background: id })}
                style={{
                  flex: 1,
                  alignItems: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: b.bg,
                  borderWidth: 2,
                  borderColor: on ? c.accent : b.line,
                }}>
                <View style={{ width: 34, height: 14, borderRadius: 4, backgroundColor: b.surface2 }} />
                <Text style={{ color: on ? c.text : b.muted, fontSize: 13, fontWeight: '700' }}>{b.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <Muted style={{ fontSize: 12, fontWeight: '700' }}>HIGHLIGHT</Muted>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {HIGHLIGHT_IDS.map((id) => {
            const h = HIGHLIGHTS[id];
            const on = id === hlId;
            return (
              <Pressable
                key={id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${h.label} highlight`}
                onPress={() => setTheme({ highlight: id })}
                style={{ alignItems: 'center', gap: 6, minWidth: 52 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: h.accent,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 3,
                    borderColor: on ? c.text : 'transparent',
                  }}>
                  {on ? <Text style={{ color: h.on, fontSize: 18, fontWeight: '900' }}>✓</Text> : null}
                </View>
                <Text style={{ color: on ? c.text : c.muted, fontSize: 12, fontWeight: '600' }}>{h.label}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: c.bg, borderRadius: 12, padding: 10 }}>
          <Chip label="Preview" active onPress={() => {}} />
          <Chip label="Chip" onPress={() => {}} />
          <View style={{ marginLeft: 'auto', backgroundColor: buildColors().good, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Text style={{ color: c.onGood, fontWeight: '800' }}>✓ Done</Text>
          </View>
        </View>
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Default weight unit</H2>
        <Muted>
          Used for totals and for exercises you haven't set a unit on. Each exercise can have its own kg/lbs switch in the
          routine editor and during a workout.
        </Muted>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Kilograms (kg)" active={data.unit === 'kg'} onPress={() => setUnit('kg')} />
          <Chip label="Pounds (lbs)" active={data.unit === 'lbs'} onPress={() => setUnit('lbs')} />
        </View>
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Distance unit</H2>
        <Muted>For cardio: distance and speed.</Muted>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Kilometers (km, km/h)" active={(data.distanceUnit ?? 'km') === 'km'} onPress={() => setDistanceUnit('km')} />
          <Chip label="Miles (mi, mph)" active={data.distanceUnit === 'mi'} onPress={() => setDistanceUnit('mi')} />
        </View>
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Plates you have</H2>
        <Muted>The plate calculator only uses the plates turned on here.</Muted>
        {(['lbs', 'kg'] as const).map((u) => (
          <View key={u} style={{ gap: 6 }}>
            <Muted style={{ fontSize: 12, fontWeight: '700' }}>{u.toUpperCase()}</Muted>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ALL_PLATES[u].map((p) => (
                <Chip key={p} label={String(p)} active={platesFor(data, u).includes(p)} onPress={() => togglePlate(u, p)} />
              ))}
            </View>
          </View>
        ))}
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Backup</H2>
        <Muted>
          Your workouts are stored on this phone only. Export a backup now and then, and before you delete the app or switch
          phones. The backup is a .json file with everything: routines, workout history, custom exercises and settings.
        </Muted>
        <Btn
          title="Export backup (.json)"
          icon="share-outline"
          variant="secondary"
          onPress={() => exportBackup().catch((e) => notify('Could not export', e instanceof Error ? e.message : String(e)))}
        />
        {importing ? (
          <View style={{ gap: 8 }}>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              placeholder="Paste the backup text here"
              placeholderTextColor={c.muted}
              multiline
              style={{ color: c.text, backgroundColor: c.surface2, borderRadius: 10, padding: 10, minHeight: 120, textAlignVertical: 'top' }}
            />
            <Btn
              title="Import pasted text"
              onPress={() => {
                try {
                  importJson(importText);
                  setImporting(false);
                  setImportText('');
                  done('Backup imported');
                } catch (e) {
                  fail(e);
                }
              }}
            />
          </View>
        ) : (
          <>
            {Platform.OS !== 'web' ? (
              <Btn
                title="Import backup file"
                icon="download-outline"
                variant="secondary"
                onPress={() =>
                  importBackupFile()
                    .then((ok) => ok && done('Backup imported'))
                    .catch(fail)
                }
              />
            ) : null}
            <Btn title="Paste backup text instead" variant="ghost" small onPress={() => setImporting(true)} />
          </>
        )}
        <Muted style={{ fontSize: 12 }}>Old .txt backups from Setbook 1.0 and 1.1 still import.</Muted>
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Export for spreadsheets</H2>
        <Muted>
          Your workout history as a .csv file, one row per set (date, workout, exercise, set, weight and unit, reps, time,
          distance, speed, incline, note). Opens in Google Sheets or Excel for your own charts. It can't be imported back: use
          the backup for that.
        </Muted>
        <Btn
          title="Export history to CSV"
          icon="grid-outline"
          variant="secondary"
          onPress={() => exportHistoryCsv().catch((e) => notify('Could not export', e instanceof Error ? e.message : String(e)))}
        />
      </Card>

      <Card>
        <H2 style={{ fontSize: 17 }}>Example data</H2>
        <Muted>Try the app with made-up data. Example workouts are labelled and can be removed in one tap.</Muted>
        <Btn title="Add example routines" variant="secondary" onPress={addSampleRoutines} />
        <Btn title="Load example workouts" variant="secondary" onPress={loadExampleHistory} />
        {examples ? (
          <Btn
            title={`Remove ${examples} example workouts`}
            variant="danger"
            onPress={async () => {
              if (await confirm('Remove example workouts?', 'Only the example workouts are removed. Your own stay.', 'Remove', true))
                removeExampleHistory();
            }}
          />
        ) : null}
      </Card>

      <T style={{ textAlign: 'center', color: c.muted, fontSize: 13 }}>Setbook 1.2</T>
    </ScrollView>
  );
}
