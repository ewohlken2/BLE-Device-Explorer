import type {Characteristic, Device, Service, State} from 'react-native-ble-plx';

export type PermissionStatus = 'unknown' | 'granted' | 'denied' | 'unsupported';

export type ConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'discovering'
  | 'disconnected'
  | 'error';

export type LogLevel = 'info' | 'success' | 'warning' | 'error';

export type LogEntry = {
  id: string;
  timestamp: string;
  message: string;
  level: LogLevel;
};

export type DecodedValue = {
  characteristicUuid: string;
  rawBase64: string;
  hex: string;
  bytes: number[];
  decimal: string;
  text?: string;
  summary: string;
  details: string;
};

export type ScannedDevice = {
  id: string;
  name: string;
  localName?: string | null;
  rssi?: number | null;
  isConnectable?: boolean | null;
  serviceUUIDs: string[];
  manufacturerData?: string | null;
  serviceData?: Record<string, string> | null;
  raw: Device;
  lastSeen: number;
};

export type CharacteristicRecord = {
  characteristic: Characteristic;
  value?: DecodedValue;
};

export type ServiceRecord = {
  service: Service;
  characteristics: CharacteristicRecord[];
};

export type WriteMode = 'withResponse' | 'withoutResponse';

export type BleContextValue = {
  bluetoothState: State | 'Unknown';
  permissionStatus: PermissionStatus;
  permissionError?: string;
  scannerError?: string;
  connectionError?: string;
  isScanning: boolean;
  devices: ScannedDevice[];
  connectedDevice?: Device;
  selectedService?: ServiceRecord;
  connectionStatus: ConnectionStatus;
  services: ServiceRecord[];
  logs: LogEntry[];
  activeSubscriptions: Record<string, boolean>;
  requestPermissions: () => Promise<boolean>;
  startScan: () => Promise<void>;
  stopScan: () => void;
  connectToDevice: (device: ScannedDevice) => Promise<void>;
  disconnect: () => Promise<void>;
  reconnect: () => Promise<void>;
  selectService: (serviceUuid: string) => void;
  clearSelectedService: () => void;
  readCharacteristic: (serviceUuid: string, characteristicUuid: string) => Promise<void>;
  subscribeToCharacteristic: (serviceUuid: string, characteristicUuid: string) => Promise<void>;
  unsubscribeFromCharacteristic: (serviceUuid: string, characteristicUuid: string) => void;
  writeHexToCharacteristic: (
    serviceUuid: string,
    characteristicUuid: string,
    hex: string,
    mode: WriteMode,
  ) => Promise<void>;
  clearLog: () => void;
};
