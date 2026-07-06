import {
  base64ToBytes,
  base64ToHex,
  bytesToBase64,
  hexToBase64,
  hexToBytes,
  normalizeUuid,
} from '../utils';

describe('BLE byte utilities', () => {
  it('converts hex payloads to bytes and base64', () => {
    expect(hexToBytes('0A ff 10')).toEqual([10, 255, 16]);
    expect(hexToBase64('0A ff 10')).toBe('Cv8Q');
  });

  it('rejects invalid hex payloads', () => {
    expect(() => hexToBytes('0AF')).toThrow('even number');
    expect(() => hexToBytes('0X')).toThrow('Invalid hex');
  });

  it('converts base64 payloads back to bytes and hex', () => {
    expect(base64ToBytes('Cv8Q')).toEqual([10, 255, 16]);
    expect(base64ToHex('Cv8Q')).toBe('0a ff 10');
    expect(bytesToBase64([66, 76, 69])).toBe('QkxF');
  });

  it('normalizes 16-bit and full Bluetooth UUIDs', () => {
    expect(normalizeUuid('180F')).toBe('180f');
    expect(normalizeUuid('00002A19-0000-1000-8000-00805F9B34FB')).toBe('2a19');
    expect(normalizeUuid('6e400003-b5a3-f393-e0a9-e50e24dcca9e')).toBe(
      '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
    );
  });
});
