import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {PermissionsAndroid, Platform} from 'react-native';
import type {Characteristic, Device, Subscription} from 'react-native-ble-plx';
import {State} from 'react-native-ble-plx';
import {bleManager} from './bleManager';
import {decodeCharacteristicValue} from './decoders';
import {characteristicKey, formatTimestamp, hexToBase64, normalizeUuid} from './utils';
import type {
  BleContextValue,
  CharacteristicRecord,
  ConnectionStatus,
  DecodedValue,
  LogEntry,
  LogLevel,
  PermissionStatus,
  ScannedDevice,
  ServiceRecord,
  WriteMode,
} from '../types/ble';

const BleContext = createContext<BleContextValue | undefined>(undefined);

function createLogEntry(message: string, level: LogLevel = 'info'): LogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: formatTimestamp(),
    message,
    level,
  };
}

function toScannedDevice(device: Device): ScannedDevice {
  return {
    id: device.id,
    name: device.name ?? device.localName ?? 'Unnamed device',
    localName: device.localName,
    rssi: device.rssi,
    isConnectable: typeof device.isConnectable === 'boolean' ? device.isConnectable : null,
    serviceUUIDs: device.serviceUUIDs ?? [],
    manufacturerData: device.manufacturerData,
    serviceData: device.serviceData,
    raw: device,
    lastSeen: Date.now(),
  };
}

async function requestAndroidPermissions(): Promise<{granted: boolean; error?: string}> {
  if (Platform.OS !== 'android') {
    return {granted: true};
  }

  const permissions =
    Number(Platform.Version) >= 31
      ? [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        ]
      : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];

  const result = await PermissionsAndroid.requestMultiple(permissions);
  const denied = permissions.filter(permission => result[permission] !== PermissionsAndroid.RESULTS.GRANTED);

  if (denied.length > 0) {
    return {
      granted: false,
      error: `Missing permission: ${denied.map(permission => permission.replace('android.permission.', '')).join(', ')}`,
    };
  }

  return {granted: true};
}

export function BleProvider({children}: {children: React.ReactNode}) {
  const [bluetoothState, setBluetoothState] = useState<State | 'Unknown'>('Unknown');
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>('unknown');
  const [permissionError, setPermissionError] = useState<string | undefined>();
  const [scannerError, setScannerError] = useState<string | undefined>();
  const [connectionError, setConnectionError] = useState<string | undefined>();
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState<ScannedDevice[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<Device | undefined>();
  const [lastConnectedDevice, setLastConnectedDevice] = useState<ScannedDevice | undefined>();
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [selectedServiceUuid, setSelectedServiceUuid] = useState<string | undefined>();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const notificationSubscriptions = useRef<Record<string, Subscription>>({});

  const addLog = useCallback((message: string, level: LogLevel = 'info') => {
    setLogs(previous => [createLogEntry(message, level), ...previous].slice(0, 160));
  }, []);

  useEffect(() => {
    const subscription = bleManager.onStateChange(state => {
      setBluetoothState(state);

      if (state !== State.PoweredOn) {
        setIsScanning(false);
        setScannerError('Bluetooth is not powered on. Enable Bluetooth to scan.');
      } else {
        setScannerError(undefined);
      }
    }, true);

    return () => {
      subscription.remove();
      bleManager.stopDeviceScan();
      Object.values(notificationSubscriptions.current).forEach(sub => sub.remove());
    };
  }, []);

  useEffect(() => {
    if (!connectedDevice) {
      return undefined;
    }

    const subscription = bleManager.onDeviceDisconnected(connectedDevice.id, (error, device) => {
      Object.values(notificationSubscriptions.current).forEach(sub => sub.remove());
      notificationSubscriptions.current = {};
      setConnectedDevice(undefined);
      setConnectionStatus('disconnected');
      setServices([]);
      setSelectedServiceUuid(undefined);

      if (error) {
        setConnectionError(error.message);
        addLog(`Disconnected from ${device?.name ?? connectedDevice.name ?? connectedDevice.id}: ${error.message}`, 'warning');
      } else {
        addLog(`Disconnected from ${device?.name ?? connectedDevice.name ?? connectedDevice.id}`, 'warning');
      }
    });

    return () => subscription.remove();
  }, [addLog, connectedDevice]);

  const requestPermissions = useCallback(async () => {
    try {
      const result = await requestAndroidPermissions();

      if (!result.granted) {
        setPermissionStatus('denied');
        setPermissionError(result.error);
        addLog(`Permission denied: ${result.error}`, 'error');
        return false;
      }

      setPermissionStatus('granted');
      setPermissionError(undefined);
      addLog('Bluetooth permissions granted', 'success');
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to request Bluetooth permissions.';
      setPermissionStatus('denied');
      setPermissionError(message);
      addLog(`Permission request failed: ${message}`, 'error');
      return false;
    }
  }, [addLog]);

  const stopScan = useCallback(() => {
    bleManager.stopDeviceScan();
    setIsScanning(false);
    addLog('Scan stopped');
  }, [addLog]);

  const startScan = useCallback(async () => {
    setScannerError(undefined);
    const granted = permissionStatus === 'granted' || (await requestPermissions());

    if (!granted) {
      return;
    }

    if (bluetoothState !== State.PoweredOn) {
      const message = 'Bluetooth is not powered on. Enable Bluetooth to scan.';
      setScannerError(message);
      addLog(message, 'warning');
      return;
    }

    bleManager.stopDeviceScan();
    setDevices([]);
    setIsScanning(true);
    addLog('Scan started');

    bleManager.startDeviceScan(null, {allowDuplicates: true}, (error, device) => {
      if (error) {
        setScannerError(error.message);
        setIsScanning(false);
        addLog(`Scan failed: ${error.message}`, 'error');
        return;
      }

      if (!device) {
        return;
      }

      const scannedDevice = toScannedDevice(device);
      setDevices(previous => {
        const existingIndex = previous.findIndex(item => item.id === scannedDevice.id);

        if (existingIndex === -1) {
          addLog(`Device discovered: ${scannedDevice.name}`, 'info');
          return [...previous, scannedDevice].sort((first, second) => (second.rssi ?? -999) - (first.rssi ?? -999));
        }

        const next = [...previous];
        next[existingIndex] = {...next[existingIndex], ...scannedDevice};
        return next.sort((first, second) => (second.rssi ?? -999) - (first.rssi ?? -999));
      });
    });
  }, [addLog, bluetoothState, permissionStatus, requestPermissions]);

  const updateCharacteristicValue = useCallback(
    (serviceUuid: string, characteristicUuid: string, value: DecodedValue) => {
      setServices(previous =>
        previous.map(record => {
          if (normalizeUuid(record.service.uuid) !== normalizeUuid(serviceUuid)) {
            return record;
          }

          return {
            ...record,
            characteristics: record.characteristics.map(characteristicRecord =>
              normalizeUuid(characteristicRecord.characteristic.uuid) === normalizeUuid(characteristicUuid)
                ? {...characteristicRecord, value}
                : characteristicRecord,
            ),
          };
        }),
      );
    },
    [],
  );

  const discoverServices = useCallback(
    async (device: Device) => {
      setConnectionStatus('discovering');
      const serviceList = await device.services();
      const serviceRecords: ServiceRecord[] = [];

      for (const service of serviceList) {
        const characteristics = await service.characteristics();
        serviceRecords.push({
          service,
          characteristics: characteristics.map((characteristic: Characteristic): CharacteristicRecord => ({characteristic})),
        });
      }

      setServices(serviceRecords);
      setConnectionStatus('connected');
      addLog(`Services discovered: ${serviceRecords.length}`, 'success');
    },
    [addLog],
  );

  const connectToDevice = useCallback(
    async (device: ScannedDevice) => {
      try {
        stopScan();
        setConnectionError(undefined);
        setConnectionStatus('connecting');
        setLastConnectedDevice(device);
        addLog(`Connecting to ${device.name}`);

        const connected = await device.raw.connect({autoConnect: false});
        setConnectedDevice(connected);
        addLog(`Connected to ${device.name}`, 'success');

        // GATT services and characteristics are not available until discovery runs.
        const discovered = await connected.discoverAllServicesAndCharacteristics();
        await discoverServices(discovered);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Connection failed.';
        setConnectionStatus('error');
        setConnectionError(message);
        addLog(`Connection failed: ${message}`, 'error');
      }
    },
    [addLog, discoverServices, stopScan],
  );

  const disconnect = useCallback(async () => {
    if (!connectedDevice) {
      return;
    }

    try {
      await connectedDevice.cancelConnection();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Disconnect failed.';
      setConnectionError(message);
      addLog(`Disconnect failed: ${message}`, 'error');
    }
  }, [addLog, connectedDevice]);

  const reconnect = useCallback(async () => {
    if (lastConnectedDevice) {
      await connectToDevice(lastConnectedDevice);
    }
  }, [connectToDevice, lastConnectedDevice]);

  const selectService = useCallback((serviceUuid: string) => {
    setSelectedServiceUuid(serviceUuid);
  }, []);

  const clearSelectedService = useCallback(() => {
    setSelectedServiceUuid(undefined);
  }, []);

  const readCharacteristic = useCallback(
    async (serviceUuid: string, characteristicUuid: string) => {
      if (!connectedDevice) {
        setConnectionError('No connected device.');
        return;
      }

      try {
        const characteristic = await bleManager.readCharacteristicForDevice(connectedDevice.id, serviceUuid, characteristicUuid);
        const decoded = decodeCharacteristicValue(characteristicUuid, characteristic.value);
        updateCharacteristicValue(serviceUuid, characteristicUuid, decoded);
        addLog(`Read ${normalizeUuid(characteristicUuid)}: ${decoded.summary}`, 'success');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Read failed.';
        addLog(`Read failed for ${normalizeUuid(characteristicUuid)}: ${message}`, 'error');
      }
    },
    [addLog, connectedDevice, updateCharacteristicValue],
  );

  const subscribeToCharacteristic = useCallback(
    async (serviceUuid: string, characteristicUuid: string) => {
      if (!connectedDevice) {
        setConnectionError('No connected device.');
        return;
      }

      const key = characteristicKey(serviceUuid, characteristicUuid);

      if (notificationSubscriptions.current[key]) {
        return;
      }

      try {
        const subscription = connectedDevice.monitorCharacteristicForService(
          serviceUuid,
          characteristicUuid,
          (error, characteristic) => {
            if (error) {
              addLog(`Notification failed for ${normalizeUuid(characteristicUuid)}: ${error.message}`, 'error');
              return;
            }

            if (!characteristic) {
              return;
            }

            const decoded = decodeCharacteristicValue(characteristicUuid, characteristic.value);
            updateCharacteristicValue(serviceUuid, characteristicUuid, decoded);
            addLog(`Notification ${normalizeUuid(characteristicUuid)}: ${decoded.summary}`, 'info');
          },
        );

        notificationSubscriptions.current[key] = subscription;
        addLog(`Subscribed to ${normalizeUuid(characteristicUuid)}`, 'success');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Subscribe failed.';
        addLog(`Subscribe failed for ${normalizeUuid(characteristicUuid)}: ${message}`, 'error');
      }
    },
    [addLog, connectedDevice, updateCharacteristicValue],
  );

  const unsubscribeFromCharacteristic = useCallback(
    (serviceUuid: string, characteristicUuid: string) => {
      const key = characteristicKey(serviceUuid, characteristicUuid);
      notificationSubscriptions.current[key]?.remove();
      delete notificationSubscriptions.current[key];
      addLog(`Unsubscribed from ${normalizeUuid(characteristicUuid)}`);
    },
    [addLog],
  );

  const writeHexToCharacteristic = useCallback(
    async (serviceUuid: string, characteristicUuid: string, hex: string, mode: WriteMode) => {
      if (!connectedDevice) {
        setConnectionError('No connected device.');
        return;
      }

      try {
        const base64Value = hexToBase64(hex);

        if (mode === 'withoutResponse') {
          await bleManager.writeCharacteristicWithoutResponseForDevice(
            connectedDevice.id,
            serviceUuid,
            characteristicUuid,
            base64Value,
          );
        } else {
          await bleManager.writeCharacteristicWithResponseForDevice(
            connectedDevice.id,
            serviceUuid,
            characteristicUuid,
            base64Value,
          );
        }

        addLog(`Write ${mode === 'withResponse' ? 'with response' : 'without response'} succeeded for ${normalizeUuid(characteristicUuid)}`, 'success');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Write failed.';
        addLog(`Write failed for ${normalizeUuid(characteristicUuid)}: ${message}`, 'error');
      }
    },
    [addLog, connectedDevice],
  );

  const activeSubscriptions = Object.keys(notificationSubscriptions.current).reduce<Record<string, boolean>>((accumulator, key) => {
    accumulator[key] = true;
    return accumulator;
  }, {});

  const selectedService = useMemo(
    () => services.find(record => normalizeUuid(record.service.uuid) === normalizeUuid(selectedServiceUuid ?? '')),
    [selectedServiceUuid, services],
  );

  const value = useMemo<BleContextValue>(
    () => ({
      bluetoothState,
      permissionStatus,
      permissionError,
      scannerError,
      connectionError,
      isScanning,
      devices,
      connectedDevice,
      selectedService,
      connectionStatus,
      services,
      logs,
      activeSubscriptions,
      requestPermissions,
      startScan,
      stopScan,
      connectToDevice,
      disconnect,
      reconnect,
      selectService,
      clearSelectedService,
      readCharacteristic,
      subscribeToCharacteristic,
      unsubscribeFromCharacteristic,
      writeHexToCharacteristic,
      clearLog: () => setLogs([]),
    }),
    [
      activeSubscriptions,
      bluetoothState,
      clearSelectedService,
      connectToDevice,
      connectedDevice,
      connectionError,
      connectionStatus,
      devices,
      disconnect,
      isScanning,
      logs,
      permissionError,
      permissionStatus,
      readCharacteristic,
      reconnect,
      requestPermissions,
      scannerError,
      selectService,
      selectedService,
      services,
      startScan,
      stopScan,
      subscribeToCharacteristic,
      unsubscribeFromCharacteristic,
      writeHexToCharacteristic,
    ],
  );

  return <BleContext.Provider value={value}>{children}</BleContext.Provider>;
}

export function useBle() {
  const context = useContext(BleContext);

  if (!context) {
    throw new Error('useBle must be used within BleProvider.');
  }

  return context;
}
