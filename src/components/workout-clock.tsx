import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useEffect, useReducer, useRef } from 'react';
import { Platform, Vibration } from 'react-native';

import { getState, useStore, workout } from '@/lib/store';

/**
 * Runs while a workout is in progress, on any screen: ends the rest timer and
 * timed sets when they reach zero, with a beep and a buzz.
 */
export function WorkoutClock() {
  const { active } = useStore();
  const player = useAudioPlayer(require('@/assets/sounds/beep.wav'));
  const running = !!(active?.rest || active?.setTimer);
  const playerRef = useRef(player);
  playerRef.current = player;

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!running) return;
    const alarm = () => {
      try {
        playerRef.current.seekTo(0);
        playerRef.current.play();
      } catch {}
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        Vibration.vibrate([0, 300, 150, 300]);
      }
    };
    const id = setInterval(() => {
      const a = getState().active;
      if (!a) return;
      const now = Date.now();
      if (a.setTimer && now >= a.setTimer.endsAt) {
        workout.toggleDone(a.setTimer.exerciseKey, a.setTimer.setIndex);
        alarm();
      } else if (a.rest && now >= a.rest.endsAt) {
        workout.skipRest();
        alarm();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  return null;
}

/** Re-renders the caller every `ms` while `enabled`, and returns the current time. */
export function useNow(enabled: boolean, ms = 500) {
  // Keep the time in state so it's never memoized away.
  const [now, tick] = useReducer(() => Date.now(), 0, () => Date.now());
  useEffect(() => {
    if (!enabled) return;
    tick();
    const id = setInterval(tick, ms);
    return () => clearInterval(id);
  }, [enabled, ms]);
  return now;
}
