import {decodeCharacteristicValue} from '../decoders';
import {bytesToBase64} from '../utils';

describe('GATT decoders', () => {
  it('decodes Battery Level 2A19 as a percentage', () => {
    const decoded = decodeCharacteristicValue('2A19', bytesToBase64([87]));

    expect(decoded.summary).toBe('87%');
    expect(decoded.details).toContain('Battery Level');
  });

  it('decodes Heart Rate Measurement 2A37 with uint8 bpm', () => {
    const decoded = decodeCharacteristicValue('2A37', bytesToBase64([0, 72]));

    expect(decoded.summary).toBe('72 bpm');
    expect(decoded.details).toContain('Heart Rate Measurement');
  });

  it('decodes Heart Rate Measurement 2A37 with uint16 bpm', () => {
    const decoded = decodeCharacteristicValue('2A37', bytesToBase64([1, 0x2c, 0x01]));

    expect(decoded.summary).toBe('300 bpm');
  });

  it('decodes Device Information strings as UTF-8 text', () => {
    const decoded = decodeCharacteristicValue('2A29', bytesToBase64([65, 99, 109, 101]));

    expect(decoded.summary).toBe('Acme');
    expect(decoded.text).toBe('Acme');
  });

  it('decodes Environmental Sensing temperature 2A6E', () => {
    const decoded = decodeCharacteristicValue('2A6E', bytesToBase64([0x39, 0x09]));

    expect(decoded.summary).toBe('23.61 C');
  });

  it('falls back to raw data for unknown characteristics', () => {
    const decoded = decodeCharacteristicValue('FFFF', bytesToBase64([1, 2, 255]));

    expect(decoded.summary).toBe('01 02 ff');
    expect(decoded.bytes).toEqual([1, 2, 255]);
  });
});
