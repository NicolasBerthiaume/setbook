# Setbook

A clean, offline workout tracker for iPhone and Android, built with Expo and React Native.

Setbook is a vibecoding experiment: I designed and directed it, and built it with Claude as my coding partner. I use it for my own training at the gym.

<p>
  <img src="screenshots/routines.png" width="200" />
  <img src="screenshots/workout.png" width="200" />
  <img src="screenshots/progress.png" width="200" />
  <img src="screenshots/plates.png" width="200" />
</p>

## Features

- **Routines and live logging.** Each set shows what you did last time, and a rest timer starts automatically when you finish it.
- **Plate calculator.** It shows what to load on each side of the bar, using only the plates your gym has.
- **Progress tracking.** Charts for estimated 1-rep max, volume and weekly workouts, plus automatic personal records.
- **83-exercise library** with search, custom exercises, and cardio logging.
- **Your choice of colors** for the background and highlight, with kg or lbs set per exercise.
- **Offline and private.** All data stays on the phone, with JSON backup and CSV export.

## Tech stack

Expo SDK 58 · React Native · TypeScript · Expo Router · Reanimated · react-native-svg (custom charts) · AsyncStorage · EAS Build

## Run it

You need [Node.js](https://nodejs.org) 20 or newer, and the Expo Go app on your phone.

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go. To build an Android APK, run:

```bash
npx eas-cli build --platform android --profile preview
```
