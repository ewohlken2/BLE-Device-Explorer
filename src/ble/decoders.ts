/* eslint-disable no-bitwise */

import type {DecodedValue} from '../types/ble';
import {base64ToBytes, bytesToHex, bytesToUtf8, normalizeUuid} from './utils';

const TEXT_CHARACTERISTICS = new Set(['2a00', '2a24', '2a25', '2a29']);

function unsigned16LE(bytes: number[], offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function signed16LE(bytes: number[], offset: number): number {
  const value = unsigned16LE(bytes, offset);
  return value > 0x7fff ? value - 0x10000 : value;
}

function decodeBluetoothFloat(bytes: number[], offset: number): number | undefined {
  if (bytes.length < offset + 4) {
    return undefined;
  }

  const rawMantissa = bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
  const mantissa = rawMantissa & 0x800000 ? rawMantissa - 0x1000000 : rawMantissa;
  const rawExponent = bytes[offset + 3];
  const exponent = rawExponent > 0x7f ? rawExponent - 0x100 : rawExponent;

  return mantissa * Math.pow(10, exponent);
}

function makeDecoded(
  characteristicUuid: string,
  rawBase64: string,
  summary: string,
  details: string,
  bytes: number[],
  text?: string,
): DecodedValue {
  return {
    characteristicUuid,
    rawBase64,
    hex: bytesToHex(bytes),
    bytes,
    decimal: bytes.join(', '),
    text,
    summary,
    details,
  };
}

export function decodeCharacteristicValue(characteristicUuid: string, rawBase64?: string | null): DecodedValue {
  const normalizedUuid = normalizeUuid(characteristicUuid);
  const safeBase64 = rawBase64 ?? '';
  const bytes = base64ToBytes(safeBase64);
  const text = bytesToUtf8(bytes);
  const hex = bytesToHex(bytes);

  if (normalizedUuid === '2a19') {
    const percentage = bytes[0] ?? 0;
    return makeDecoded(
      normalizedUuid,
      safeBase64,
      `${percentage}%`,
      `Battery Level: ${percentage}%`,
      bytes,
      text,
    );
  }

  if (normalizedUuid === '2a37') {
    const flags = bytes[0] ?? 0;
    const isUint16 = (flags & 0x01) === 0x01;
    const bpm = isUint16 ? unsigned16LE(bytes, 1) : bytes[1] ?? 0;
    const contactDetected = (flags & 0x06) === 0x06;
    const energyPresent = (flags & 0x08) === 0x08;
    const rrIntervalsPresent = (flags & 0x10) === 0x10;
    const parts = [
      `Heart Rate Measurement: ${bpm} bpm`,
      `format=${isUint16 ? 'uint16' : 'uint8'}`,
      `contact=${contactDetected ? 'detected' : 'not detected/unsupported'}`,
    ];

    if (energyPresent && bytes.length >= (isUint16 ? 5 : 4)) {
      parts.push(`energy=${unsigned16LE(bytes, isUint16 ? 3 : 2)}`);
    }

    if (rrIntervalsPresent) {
      parts.push('RR intervals present');
    }

    return makeDecoded(normalizedUuid, safeBase64, `${bpm} bpm`, parts.join(' | '), bytes, text);
  }

  if (TEXT_CHARACTERISTICS.has(normalizedUuid)) {
    const value = text ?? hex;
    return makeDecoded(normalizedUuid, safeBase64, value, `UTF-8 String: ${value}`, bytes, text);
  }

  if (normalizedUuid === '2a6e' && bytes.length >= 2) {
    const celsius = signed16LE(bytes, 0) / 100;
    return makeDecoded(
      normalizedUuid,
      safeBase64,
      `${celsius.toFixed(2)} C`,
      `Environmental Sensing Temperature: ${celsius.toFixed(2)} C`,
      bytes,
      text,
    );
  }

  if (normalizedUuid === '2a1c') {
    const flags = bytes[0] ?? 0;
    const celsius = decodeBluetoothFloat(bytes, 1);

    if (celsius !== undefined) {
      const unit = (flags & 0x01) === 0x01 ? 'F' : 'C';
      return makeDecoded(
        normalizedUuid,
        safeBase64,
        `${celsius.toFixed(2)} ${unit}`,
        `Temperature Measurement: ${celsius.toFixed(2)} ${unit}`,
        bytes,
        text,
      );
    }
  }

  return makeDecoded(normalizedUuid, safeBase64, hex, `Raw payload: ${hex || 'empty'}`, bytes, text);
}
