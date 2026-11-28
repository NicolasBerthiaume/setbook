import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Alert, Platform } from 'react-native';

import { displayName } from './exercises';
import { distToDisplay, num, toDisplay } from './format';
import { exportJson, findExercise, getState, importJson } from './store';
import type { AppData } from './types';

function stamp() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function isoDate(ts: number) {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hhmm(ts: number) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function cell(v: string | number | null | undefined) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Workout history as CSV, one row per set, for spreadsheets and charts. Example workouts are left out. */
export function historyCsv(data: AppData) {
  const du = data.distanceUnit ?? 'km';
  const header = [
    'Date',
    'Start time',
    'Workout',
    'Exercise',
    'Muscle',
    'Set',
    'Weight',
    'Weight unit',
    'Reps',
    'Seconds',
    'Distance',
    'Distance unit',
    'Speed',
    'Incline %',
    'Note',
  ];
  const rows: string[] = [header.join(',')];
  const workouts = data.workouts.filter((w) => !w.example).sort((a, b) => a.startedAt - b.startedAt);
  for (const w of workouts) {
    for (const e of w.exercises) {
      const info = findExercise(data, e.exerciseId);
      const unit = e.unit ?? data.unit;
      const weighted = info.kind === 'weight_reps';
      e.sets.forEach((s, i) => {
        rows.push(
          [
            isoDate(w.startedAt),
            hhmm(w.startedAt),
            w.name,
            displayName(info),
            info.muscle,
            i + 1,
            weighted && s.weight != null ? num(toDisplay(s.weight, unit)) : '',
            weighted ? unit : '',
            s.reps,
            s.seconds,
            s.distance != null ? num(distToDisplay(s.distance, du)) : '',
            s.distance != null || s.speed != null ? du : '',
            s.speed != null ? num(distToDisplay(s.speed, du)) : '',
            s.incline != null ? num(s.incline) : '',
            i === 0 ? e.note : '',
          ]
            .map(cell)
            .join(','),
        );
      });
    }
  }
  return rows.join('\r\n') + '\r\n';
}

function webDownload(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareFile(name: string, mime: string, content: string) {
  const file = new File(Paths.cache, name);
  if (file.exists) file.delete();
  file.create();
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: name, UTI: mime === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
}

/** Lets the user pick a folder (e.g. Downloads) and writes the file there. Android only. */
async function saveToFolder(name: string, mime: string, content: string) {
  const dir = await Directory.pickDirectoryAsync();
  const file = dir.createFile(name, mime);
  await file.write(content);
  return true;
}

/**
 * Hands a file to the user. Android asks whether to save it in a folder or share it (Drive, email...);
 * iPhone opens the share sheet (which has Save to Files); web downloads it.
 */
export async function deliverFile(name: string, mime: string, content: string): Promise<void> {
  if (Platform.OS === 'web') {
    webDownload(name, mime, content);
    return;
  }
  if (Platform.OS !== 'android') {
    await shareFile(name, mime, content);
    return;
  }
  const choice = await new Promise<'save' | 'share' | null>((resolve) =>
    Alert.alert(name, 'Save it to a folder on your phone, or share it (Drive, email, messages)?', [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
      { text: 'Share', onPress: () => resolve('share') },
      { text: 'Save to phone', onPress: () => resolve('save') },
    ], { cancelable: true, onDismiss: () => resolve(null) }),
  );
  if (choice === 'share') await shareFile(name, mime, content);
  if (choice === 'save') {
    try {
      await saveToFolder(name, mime, content);
      Alert.alert('Saved', `${name} was saved in the folder you picked.`);
    } catch (e) {
      // Picking no folder lands here too.
      if (e instanceof Error && !/cancel/i.test(e.message)) Alert.alert('Could not save', e.message);
    }
  }
}

export function exportBackup() {
  return deliverFile(`setbook-backup-${stamp()}.json`, 'application/json', exportJson());
}

export function exportHistoryCsv() {
  return deliverFile(`setbook-history-${stamp()}.csv`, 'text/csv', historyCsv(getState().data));
}

/** Opens the file picker and restores the chosen backup (.json, or an old .txt). Returns false if nothing was picked. */
export async function importBackupFile(): Promise<boolean> {
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled || !picked.result) return false;
  importJson(await picked.result.text());
  return true;
}
