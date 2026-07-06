import React, {useMemo, useState} from 'react';
import {FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View} from 'react-native';
import {useBle} from '../ble/BleProvider';
import {DeviceCard} from '../components/DeviceCard';
import {OperationLog} from '../components/OperationLog';
import {colors, radius, spacing, typography} from '../theme';
import type {ScannedDevice} from '../types/ble';

type Props = {
  onOpenDevice: () => void;
};

export function ScannerScreen({onOpenDevice}: Props) {
  const {
    bluetoothState,
    permissionStatus,
    permissionError,
    scannerError,
    isScanning,
    devices,
    logs,
    clearLog,
    startScan,
    stopScan,
    connectToDevice,
  } = useBle();
  const [filter, setFilter] = useState('');
  const [isConnectingId, setIsConnectingId] = useState<string | undefined>();

  const filteredDevices = useMemo(() => {
    const needle = filter.trim().toLowerCase();

    if (!needle) {
      return devices;
    }

    return devices.filter(device => {
      const serviceMatch = device.serviceUUIDs.some(uuid => uuid.toLowerCase().includes(needle));
      return device.name.toLowerCase().includes(needle) || device.id.toLowerCase().includes(needle) || serviceMatch;
    });
  }, [devices, filter]);

  async function handleConnect(device: ScannedDevice) {
    setIsConnectingId(device.id);
    await connectToDevice(device);
    setIsConnectingId(undefined);
    onOpenDevice();
  }

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={filteredDevices}
      keyExtractor={item => item.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.headerStack}>
          <View style={styles.hero}>
            <Text style={styles.kicker}>BLE Device Explorer</Text>
            <Text style={styles.title}>Inspect nearby GATT devices.</Text>
            <Text style={styles.subtitle}>
              Scan advertisements, connect, discover services, read characteristics, write hex payloads, and watch notifications.
            </Text>
          </View>

          <View style={styles.statusGrid}>
            <View style={styles.statusTile}>
              <Text style={styles.statusLabel}>Bluetooth</Text>
              <Text style={styles.statusValue}>{bluetoothState}</Text>
            </View>
            <View style={styles.statusTile}>
              <Text style={styles.statusLabel}>Permissions</Text>
              <Text style={styles.statusValue}>{permissionStatus}</Text>
            </View>
            <View style={styles.statusTile}>
              <Text style={styles.statusLabel}>Devices</Text>
              <Text style={styles.statusValue}>{devices.length}</Text>
            </View>
          </View>

          {permissionError ? <Text style={styles.errorBanner}>{permissionError}</Text> : null}
          {scannerError ? <Text style={styles.errorBanner}>{scannerError}</Text> : null}

          <View style={styles.controls}>
            <TextInput
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Filter by name, ID, or service UUID"
              placeholderTextColor={colors.subtle}
              style={styles.search}
              value={filter}
              onChangeText={setFilter}
            />
            <Pressable style={[styles.primaryButton, isScanning && styles.stopButton]} onPress={isScanning ? stopScan : startScan}>
              <Text style={styles.primaryButtonText}>{isScanning ? 'Stop scan' : 'Start scan'}</Text>
            </Pressable>
          </View>

          <OperationLog logs={logs} onClear={clearLog} />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Nearby devices</Text>
            <Text style={styles.sectionMeta}>{filteredDevices.length} shown</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{isScanning ? 'Listening for advertisements' : 'No devices yet'}</Text>
          <Text style={styles.emptyText}>
            {isScanning
              ? 'Move closer to a powered BLE peripheral or try removing the filter.'
              : 'Start a scan or pull down to rescan when a test device is nearby.'}
          </Text>
        </View>
      }
      refreshControl={<RefreshControl refreshing={isScanning} tintColor={colors.accent} onRefresh={startScan} />}
      renderItem={({item}) => (
        <View style={styles.cardWrap}>
          <DeviceCard device={item} onPress={() => handleConnect(item)} />
          {isConnectingId === item.id ? <Text style={styles.connecting}>Connecting and discovering GATT database...</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  cardWrap: {
    gap: spacing.sm,
  },
  connecting: {
    color: colors.accent,
    fontSize: typography.small,
    fontWeight: '800',
    paddingHorizontal: spacing.sm,
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  controls: {
    gap: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.xl,
  },
  emptyText: {
    color: colors.muted,
    fontSize: typography.body,
    lineHeight: 22,
    textAlign: 'center',
  },
  emptyTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '900',
  },
  errorBanner: {
    backgroundColor: '#3A1520',
    borderColor: colors.danger,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.danger,
    fontSize: typography.body,
    fontWeight: '800',
    padding: spacing.md,
  },
  headerStack: {
    gap: spacing.lg,
  },
  hero: {
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  kicker: {
    color: colors.accent,
    fontFamily: typography.mono,
    fontSize: typography.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  primaryButtonText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '900',
  },
  search: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontSize: typography.body,
    padding: spacing.lg,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionMeta: {
    color: colors.subtle,
    fontSize: typography.small,
    fontWeight: '800',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '900',
  },
  statusGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statusLabel: {
    color: colors.subtle,
    fontSize: typography.small,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  statusTile: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  statusValue: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '900',
  },
  stopButton: {
    backgroundColor: colors.warning,
  },
  subtitle: {
    color: colors.muted,
    fontSize: typography.body,
    lineHeight: 23,
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '900',
    lineHeight: 34,
  },
});
