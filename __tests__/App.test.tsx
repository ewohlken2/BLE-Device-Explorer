/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-ble-plx', () => {
  class MockBleManager {
    onStateChange = jest.fn(() => ({remove: jest.fn()}));
    stopDeviceScan = jest.fn();
  }

  return {
    BleManager: MockBleManager,
    State: {
      PoweredOn: 'PoweredOn',
    },
  };
});

test('renders scanner shell correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
