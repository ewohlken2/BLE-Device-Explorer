# BLE Device Explorer

BLE Device Explorer is a React Native + TypeScript mobile app for inspecting Bluetooth Low Energy peripherals. It is built like a compact DevTools panel for BLE: scan nearby advertisements, connect, discover the GATT database, read and write characteristic values, subscribe to notifications, and decode common Bluetooth SIG characteristics.

## What It Demonstrates

- Bluetooth and location permission handling for Android and iOS.
- BLE manager state handling, including powered-off Bluetooth states.
- Scanning with duplicate suppression by device ID while updating RSSI and advertisement metadata.
- Filtering by device name, device ID, or advertised service UUID.
- Device connection, graceful disconnect handling, reconnect support, and GATT discovery.
- Services and characteristics views with friendly names for common UUIDs.
- Characteristic read, write-with-response, write-without-response, notify, and indicate flows.
- Base64 BLE payload decoding into hex, decimal bytes, and UTF-8 text when valid.
- Hex payload validation and conversion to base64 before writes.
- Timestamped operation logging for scans, discoveries, connections, reads, writes, notifications, and errors.

## Project Structure

```text
src/
  ble/
    BleProvider.tsx      # BLE state, permissions, scan/connect/read/write/notify operations
    bleManager.ts        # Singleton react-native-ble-plx manager
    decoders.ts          # Common GATT characteristic decoders
    gattNames.ts         # Friendly service and characteristic names
    utils.ts             # UUID, hex, byte, base64, and UTF-8 helpers
  components/
    CharacteristicCard.tsx
    DeviceCard.tsx
    HexWriteModal.tsx
    OperationLog.tsx
    ServiceCard.tsx
  screens/
    DeviceScreen.tsx
    ScannerScreen.tsx
    ServiceDetailScreen.tsx
  types/
    ble.ts
```

## Run the App

Install dependencies:

```sh
npm install
```

Start Metro:

```sh
npm start
```

Run on Android with a connected phone or emulator:

```sh
npm run android
```

Build a debug APK for sideloading onto an Android phone:

```sh
cd android
./gradlew assembleDebug
```

The generated APK is at:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Run on iOS:

```sh
cd ios
bundle install
bundle exec pod install
cd ..
npm run ios
```

BLE scanning and connection should be tested on a physical device. Simulators usually cannot scan nearby BLE peripherals.

## Permission Notes

Android:

- Android 12+ requires `BLUETOOTH_SCAN` and `BLUETOOTH_CONNECT`.
- Android 11 and earlier require location permission for BLE scanning.
- This app also requests fine location on Android 12+ because many real BLE workflows still depend on location-adjacent scan metadata and OEM behavior can vary.
- The manifest declares `android.hardware.bluetooth_le` as required.

iOS:

- `NSBluetoothAlwaysUsageDescription` is configured for CoreBluetooth prompts.
- `NSLocationWhenInUseUsageDescription` is included for platform and device compatibility.
- If you add background BLE behavior later, enable the proper background modes in Xcode. This app is foreground-only.

## Suggested Test Devices

- Heart-rate straps or watches exposing Heart Rate service `180D`.
- Battery-powered BLE accessories exposing Battery service `180F`.
- ESP32 BLE peripherals running a custom GATT server.
- Environmental sensors exposing Environmental Sensing service `181A`.
- Nordic UART or similar custom BLE peripherals for read/write/notify testing.

## Common Decoders

The app includes simple decoders for:

- Battery Level `2A19`
- Heart Rate Measurement `2A37`
- Device Name `2A00`
- Manufacturer Name String `2A29`
- Model Number String `2A24`
- Serial Number String `2A25`
- Temperature Measurement `2A1C`
- Environmental Sensing Temperature `2A6E`

Unknown characteristics fall back to raw hex, decimal bytes, and UTF-8 text when valid.

## Verification

Run unit tests:

```sh
npm test
```

Run TypeScript checking:

```sh
npx tsc --noEmit
```

Run linting:

```sh
npm run lint
```
