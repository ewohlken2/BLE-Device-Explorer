import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {ScannedDevice} from '../types/ble';
import {colors, radius, spacing, typography} from '../theme';

type Props = {
  device: ScannedDevice;
  onPress: () => void;
};

function signalLabel(rssi?: number | null): string {
  if (rssi == null) {
    return 'RSSI --';
  }

  if (rssi >= -55) {
    return `${rssi} dBm strong`;
  }

  if (rssi >= -75) {
    return `${rssi} dBm usable`;
  }

  return `${rssi} dBm weak`;
}

export function DeviceCard({device, onPress}: Props) {
  return (
    <Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.identity}>
          <Text style={styles.name}>{device.name}</Text>
          <Text style={styles.id}>{device.id}</Text>
        </View>
        <View style={styles.signalBadge}>
          <Text style={styles.signalText}>{signalLabel(device.rssi)}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Connectable</Text>
        <Text style={styles.metaValue}>
          {device.isConnectable == null ? 'Unknown' : device.isConnectable ? 'Yes' : 'No'}
        </Text>
      </View>

      <View style={styles.uuidWrap}>
        {device.serviceUUIDs.length === 0 ? (
          <Text style={styles.emptyUuid}>No advertised services</Text>
        ) : (
          device.serviceUUIDs.map(uuid => (
            <View style={styles.uuidPill} key={uuid}>
              <Text style={styles.uuidText}>{uuid}</Text>
            </View>
          ))
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  cardPressed: {
    backgroundColor: colors.panelElevated,
    transform: [{scale: 0.99}],
  },
  emptyUuid: {
    color: colors.subtle,
    fontSize: typography.small,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  id: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
    marginTop: spacing.xs,
  },
  identity: {
    flex: 1,
  },
  metaLabel: {
    color: colors.muted,
    fontSize: typography.small,
    textTransform: 'uppercase',
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaValue: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '700',
  },
  name: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '800',
  },
  signalBadge: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  signalText: {
    color: colors.accent,
    fontSize: typography.small,
    fontWeight: '800',
  },
  uuidPill: {
    backgroundColor: colors.panelSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  uuidText: {
    color: colors.muted,
    fontFamily: typography.mono,
    fontSize: typography.small,
  },
  uuidWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
