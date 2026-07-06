/* eslint-disable no-bitwise, no-control-regex */

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const BLUETOOTH_BASE_UUID_PREFIX = '0000';
const BLUETOOTH_BASE_UUID_SUFFIX = '-0000-1000-8000-00805f9b34fb';

export function normalizeUuid(uuid: string): string {
  const normalized = uuid.trim().toLowerCase();

  if (
    normalized.length === 36 &&
    normalized.startsWith(BLUETOOTH_BASE_UUID_PREFIX) &&
    normalized.endsWith(BLUETOOTH_BASE_UUID_SUFFIX)
  ) {
    return normalized.slice(4, 8);
  }

  return normalized;
}

export function compactHex(hex: string): string {
  return hex.replace(/[\s:-]/g, '').toLowerCase();
}

export function hexToBytes(hex: string): number[] {
  const clean = compactHex(hex);

  if (clean.length === 0) {
    return [];
  }

  if (clean.length % 2 !== 0) {
    throw new Error('Hex payload must contain an even number of characters.');
  }

  if (!/^[0-9a-f]+$/i.test(clean)) {
    throw new Error('Invalid hex payload. Use only 0-9 and A-F characters.');
  }

  const bytes: number[] = [];
  for (let index = 0; index < clean.length; index += 2) {
    bytes.push(Number.parseInt(clean.slice(index, index + 2), 16));
  }

  return bytes;
}

export function bytesToHex(bytes: number[]): string {
  return bytes.map(byte => byte.toString(16).padStart(2, '0')).join(' ');
}

export function bytesToBase64(bytes: number[]): string {
  let output = '';

  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const second = bytes[index + 1] ?? 0;
    const third = bytes[index + 2] ?? 0;
    const triplet = (first << 16) | (second << 8) | third;

    output += BASE64_ALPHABET[(triplet >> 18) & 63];
    output += BASE64_ALPHABET[(triplet >> 12) & 63];
    output += index + 1 < bytes.length ? BASE64_ALPHABET[(triplet >> 6) & 63] : '=';
    output += index + 2 < bytes.length ? BASE64_ALPHABET[triplet & 63] : '=';
  }

  return output;
}

export function base64ToBytes(base64: string): number[] {
  const clean = base64.replace(/\s/g, '');

  if (clean.length === 0) {
    return [];
  }

  if (clean.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(clean)) {
    throw new Error('Invalid base64 payload.');
  }

  const bytes: number[] = [];

  for (let index = 0; index < clean.length; index += 4) {
    const encoded1 = BASE64_ALPHABET.indexOf(clean[index]);
    const encoded2 = BASE64_ALPHABET.indexOf(clean[index + 1]);
    const encoded3 = clean[index + 2] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[index + 2]);
    const encoded4 = clean[index + 3] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[index + 3]);

    if (encoded1 < 0 || encoded2 < 0 || encoded3 < 0 || encoded4 < 0) {
      throw new Error('Invalid base64 payload.');
    }

    const triplet = (encoded1 << 18) | (encoded2 << 12) | (encoded3 << 6) | encoded4;
    bytes.push((triplet >> 16) & 255);

    if (clean[index + 2] !== '=') {
      bytes.push((triplet >> 8) & 255);
    }

    if (clean[index + 3] !== '=') {
      bytes.push(triplet & 255);
    }
  }

  return bytes;
}

export function hexToBase64(hex: string): string {
  return bytesToBase64(hexToBytes(hex));
}

export function base64ToHex(base64: string): string {
  return bytesToHex(base64ToBytes(base64));
}

export function bytesToUtf8(bytes: number[]): string | undefined {
  if (bytes.length === 0) {
    return undefined;
  }

  try {
    const percentEncoded = bytes.map(byte => `%${byte.toString(16).padStart(2, '0')}`).join('');
    const decoded = decodeURIComponent(percentEncoded);

    if (decoded.includes('\uFFFD') || /[\u0000-\u0008\u000E-\u001F]/.test(decoded)) {
      return undefined;
    }

    return decoded;
  } catch {
    return undefined;
  }
}

export function characteristicKey(serviceUuid: string, characteristicUuid: string): string {
  return `${normalizeUuid(serviceUuid)}:${normalizeUuid(characteristicUuid)}`;
}

export function formatTimestamp(date = new Date()): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
