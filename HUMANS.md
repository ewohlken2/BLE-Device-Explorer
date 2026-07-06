# HUMANS.md

This file is for human reading only. It is not an application input, runtime contract, generated artifact, or instruction file for automated agents.

## Project At A Glance

BLE Device Explorer is a React Native, Expo, and TypeScript mobile app for inspecting Bluetooth Low Energy peripherals. It scans nearby BLE advertisements, connects to a selected device, discovers its GATT services and characteristics, and lets a user read, write, and subscribe to characteristic values.

The app is built like a compact BLE debugging console for a physical phone. The iOS target is expected to use an Expo/EAS development build because native BLE functionality is not available in Expo Go.

## Key Parts

- `App.tsx` owns the simple screen route state. It switches between the scanner, connected-device, and service-detail screens.
- `src/ble/BleProvider.tsx` is the main data and behavior hub. It owns BLE permissions, Bluetooth state, scanning, connection state, discovered services, selected service state, characteristic reads/writes/subscriptions, and the operation log.
- `src/ble/bleManager.ts` exposes the singleton `react-native-ble-plx` manager used for native BLE operations.
- `src/ble/utils.ts` contains UUID normalization, characteristic subscription keys, hex/base64 conversion, byte formatting, UTF-8 decoding, and timestamp formatting.
- `src/ble/decoders.ts` turns BLE characteristic base64 payloads into human-readable summaries, details, hex, decimal bytes, and text when possible.
- `src/ble/gattNames.ts` maps common Bluetooth SIG service and characteristic UUIDs to friendly display names.
- `src/types/ble.ts` defines the shared data shapes that move between the provider, screens, and components.
- `src/screens/ScannerScreen.tsx` displays Bluetooth and permission state, starts and stops scanning, filters discovered devices, and opens the connected-device view after a connect attempt.
- `src/screens/DeviceScreen.tsx` displays the connected device, connection status, discovered services, reconnect/disconnect actions, and the shared operation log.
- `src/screens/ServiceDetailScreen.tsx` displays the selected service and its characteristics, then wires read, write, subscribe, and unsubscribe actions into each characteristic card.
- `src/components/*` contains reusable UI blocks for devices, services, characteristics, hex writes, and the operation log.
- `android/`, `ios/`, `app.json`, and `eas.json` contain native project configuration, permissions, build settings, and app metadata.

## Mock Interaction

1. A tester opens the app on a physical phone with Bluetooth enabled.
2. `App.tsx` renders `ScannerScreen` inside `BleProvider`.
3. `BleProvider` starts listening to native Bluetooth state through `bleManager.onStateChange`.
4. The tester taps `Start scan`.
5. `ScannerScreen` calls `startScan` from `useBle`.
6. `startScan` requests platform permissions if they are not already granted.
7. If Bluetooth is powered on and permissions are granted, `BleProvider` clears the old device list, marks scanning active, logs `Scan started`, and calls `bleManager.startDeviceScan`.
8. A nearby heart-rate strap advertises itself.
9. The native BLE layer reports a `Device` object to the scan callback.
10. `BleProvider` converts that native object into a `ScannedDevice`, stores it in `devices`, sorts by RSSI, and logs that the device was discovered.
11. `ScannerScreen` re-renders from context state and shows a `DeviceCard` with the device name, ID, RSSI, connectability, and advertised service UUIDs.
12. The tester taps the device card.
13. `ScannerScreen` calls `connectToDevice`.
14. `BleProvider` stops scanning, sets connection status to `connecting`, remembers the device for reconnect, and calls `device.raw.connect`.
15. After the connection succeeds, `BleProvider` calls `discoverAllServicesAndCharacteristics`, then reads each service and its characteristics into `services`.
16. `ScannerScreen` asks `App.tsx` to move to the connected-device route.
17. `DeviceScreen` reads `connectedDevice`, `connectionStatus`, and `services` from context, then renders a service list.
18. The tester opens the Heart Rate service.
19. `DeviceScreen` calls `selectService` and `App.tsx` switches to `ServiceDetailScreen`.
20. `ServiceDetailScreen` reads `selectedService` from context and renders each characteristic in a `CharacteristicCard`.
21. The tester taps `Subscribe` on Heart Rate Measurement.
22. `CharacteristicCard` calls `subscribeToCharacteristic`.
23. `BleProvider` calls `connectedDevice.monitorCharacteristicForService` and stores the subscription by a normalized `serviceUuid:characteristicUuid` key.
24. The heart-rate strap sends a notification.
25. The notification callback receives a characteristic value as base64, passes it to `decodeCharacteristicValue`, updates the matching characteristic record in `services`, and writes an operation log entry.
26. `ServiceDetailScreen` re-renders. The characteristic card now shows the decoded heart-rate summary, raw hex, decimal bytes, and text if the payload is valid UTF-8.
27. If the tester writes to a writable characteristic, `HexWriteModal` collects a hex payload and write mode. `BleProvider` converts hex to base64 and calls the correct `react-native-ble-plx` write method.
28. If the peripheral disconnects, the disconnect listener clears active notification subscriptions, clears discovered services and selected service state, marks the connection disconnected, and logs the event.

## How Data Moves Through The App

The data flow is centered on `BleProvider`.

```text
Native BLE stack
  -> react-native-ble-plx BleManager
  -> src/ble/BleProvider.tsx
  -> React context value from useBle()
  -> screens
  -> components
  -> user actions
  -> BleProvider methods
  -> react-native-ble-plx BleManager
  -> native BLE stack
```

### Scan Data

Native advertisement events enter through `bleManager.startDeviceScan`. The scan callback receives `react-native-ble-plx` `Device` objects. `BleProvider` maps each one into a `ScannedDevice` with a stable app shape: ID, display name, RSSI, connectability, advertised service UUIDs, manufacturer data, service data, original raw device, and `lastSeen`.

The provider stores these records in `devices`. Existing devices are updated by ID, new devices are appended, and the list is sorted by RSSI. `ScannerScreen` receives the updated list through `useBle`, applies the local text filter, and renders `DeviceCard` components.

### Connection And Discovery Data

When the user selects a device, the UI calls `connectToDevice`. The provider stops scanning, updates connection status, stores the selected scanned device as `lastConnectedDevice`, and asks the native device object to connect.

After connection, the provider runs `discoverAllServicesAndCharacteristics`, then fetches services and characteristics. Each discovered service becomes a `ServiceRecord`:

```text
ServiceRecord
  service: native Service
  characteristics: CharacteristicRecord[]
```

Those records are stored in `services`. `DeviceScreen` renders them with friendly GATT names where known. Selecting a service stores its UUID in `selectedServiceUuid`; the provider derives `selectedService` from `services` and exposes it to `ServiceDetailScreen`.

### Characteristic Read And Notification Data

Reads and notifications both follow the same decoding path:

```text
base64 characteristic value
  -> decodeCharacteristicValue
  -> DecodedValue
  -> updateCharacteristicValue
  -> services state
  -> CharacteristicCard display
```

`react-native-ble-plx` exposes characteristic values as base64 strings. `decodeCharacteristicValue` converts base64 to bytes, formats hex and decimal bytes, attempts UTF-8 decoding, and applies known decoders for common UUIDs such as Battery Level, Heart Rate Measurement, Device Name, temperature, and manufacturer/model/serial strings.

The resulting `DecodedValue` is written back into the matching `CharacteristicRecord`. The UI does not decode payloads itself; it only displays the provider's decoded value.

### Write Data

Writes move in the opposite direction. The user enters hex in `HexWriteModal`. The selected write mode is either `withResponse` or `withoutResponse`. `writeHexToCharacteristic` validates and converts the hex payload to base64 with `hexToBase64`, then calls the matching BLE write method:

- `writeCharacteristicWithResponseForDevice`
- `writeCharacteristicWithoutResponseForDevice`

Write results are not stored as characteristic values. Successes and failures are recorded in the operation log.

### Log Data

Most BLE actions call `addLog`. Logs are timestamped, assigned an ID, categorized by level, and stored newest-first with a cap of 160 entries. `OperationLog` is shown on scanner, device, and service-detail screens, so the same event trail follows the user through the interaction.

### State Ownership

The screens are mostly presenters and action dispatchers. They keep only local UI state such as filters, selected busy actions, modal visibility, and route changes. BLE state lives in `BleProvider`, while native BLE side effects go through `react-native-ble-plx`.

That separation means a typical action looks like this:

```text
User taps a button
  -> screen/component calls a useBle action
  -> BleProvider performs the BLE operation
  -> BleProvider updates React state and logs
  -> subscribed screens/components re-render
```
