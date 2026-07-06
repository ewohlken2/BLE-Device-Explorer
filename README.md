# BLE Device Explorer

A barebones Expo React Native app for exploring nearby Bluetooth Low Energy devices.

## Requirements

- Node.js 22.11 or newer
- npm
- Expo CLI
- EAS CLI for development builds
- A physical iOS or Android device with Bluetooth support

## Setup

```powershell
npm install
```

## Run

Start Metro for a development build:

```powershell
npm start
```

Run on Android:

```powershell
npm run android
```

Run on iOS:

```powershell
npm run ios
```

For iOS BLE testing, use an Expo/EAS development build on a physical iPhone. Expo Go does not support this app's native BLE functionality.

## Test

```powershell
npm test
```

## Useful Commands

```powershell
npm run lint
npx tsc --noEmit
```
