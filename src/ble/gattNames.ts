import {normalizeUuid} from './utils';

export const SERVICE_NAMES: Record<string, string> = {
  '180a': 'Device Information',
  '180d': 'Heart Rate',
  '180f': 'Battery',
  '181a': 'Environmental Sensing',
};

export const CHARACTERISTIC_NAMES: Record<string, string> = {
  '2a00': 'Device Name',
  '2a19': 'Battery Level',
  '2a1c': 'Temperature Measurement',
  '2a24': 'Model Number String',
  '2a25': 'Serial Number String',
  '2a29': 'Manufacturer Name String',
  '2a37': 'Heart Rate Measurement',
  '2a6e': 'Temperature',
};

export function getServiceName(uuid: string): string {
  return SERVICE_NAMES[normalizeUuid(uuid)] ?? 'Custom Service';
}

export function getCharacteristicName(uuid: string): string {
  return CHARACTERISTIC_NAMES[normalizeUuid(uuid)] ?? 'Custom Characteristic';
}
