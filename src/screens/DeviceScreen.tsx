import React from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {useBle} from '../ble/BleProvider';
import {OperationLog} from '../components/OperationLog';
import {ServiceCard} from '../components/ServiceCard';
import {colors, radius, spacing, typography} from '../theme';
import type {ServiceRecord} from '../types/ble';

type Props = {
  onBack: () => void;
  onOpenService: () => void;
};

export function DeviceScreen({onBack, onOpenService}: Props) {
  const {
    connectedDevice,
    connectionStatus,
    connectionError,
    services,
    logs,
    clearLog,
    disconnect,
    reconnect,
    selectService,
  } = useBle();

  function openService(record: ServiceRecord) {
    selectService(record.service.uuid);
    onOpenService();
  }

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={services}
      keyExtractor={item => item.service.uuid}
      ListHeaderComponent={
        <View style={styles.headerStack}>
          <View style={styles.navRow}>
            <Pressable onPress={onBack}>
              <Text style={styles.navAction}>Scanner</Text>
            </Pressable>
            <Pressable onPress={disconnect}>
              <Text style={styles.disconnect}>Disconnect</Text>
            </Pressable>
          </View>

          <View style={styles.devicePanel}>
            <Text style={styles.kicker}>Connected Device</Text>
            <Text style={styles.title}>{connectedDevice?.name ?? 'No active device'}</Text>
            <Text style={styles.id}>{connectedDevice?.id ?? 'Reconnect or return to scanner'}</Text>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Status</Text>
              <Text style={styles.statusValue}>{connectionStatus}</Text>
            </View>
          </View>

          {connectionError ? (
            <View style={styles.errorPanel}>
              <Text style={styles.errorText}>{connectionError}</Text>
              <Pressable style={styles.reconnectButton} onPress={reconnect}>
                <Text style={styles.reconnectText}>Reconnect</Text>
              </Pressable>
            </View>
          ) : null}

          <OperationLog logs={logs} onClear={clearLog} />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>GATT services</Text>
            <Text style={styles.sectionMeta}>{services.length} discovered</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No services available</Text>
          <Text style={styles.emptyText}>
            Services appear after a successful connection and GATT discovery. Reconnect if the peripheral dropped the link.
          </Text>
          <Pressable style={styles.reconnectButton} onPress={reconnect}>
            <Text style={styles.reconnectText}>Reconnect</Text>
          </Pressable>
        </View>
      }
      renderItem={({item}) => <ServiceCard record={item} onPress={() => openService(item)} />}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  devicePanel: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  disconnect: {
    color: colors.warning,
    fontSize: typography.body,
    fontWeight: '900',
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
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
  errorPanel: {
    backgroundColor: '#3A1520',
    borderColor: colors.danger,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.body,
    fontWeight: '800',
  },
  headerStack: {
    gap: spacing.lg,
  },
  id: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
  },
  kicker: {
    color: colors.accent,
    fontFamily: typography.mono,
    fontSize: typography.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  navAction: {
    color: colors.accent,
    fontSize: typography.body,
    fontWeight: '900',
  },
  navRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reconnectButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  reconnectText: {
    color: colors.black,
    fontSize: typography.small,
    fontWeight: '900',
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
  statusLabel: {
    color: colors.subtle,
    fontSize: typography.small,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  statusRow: {
    alignItems: 'center',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.md,
  },
  statusValue: {
    color: colors.success,
    fontSize: typography.body,
    fontWeight: '900',
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '900',
  },
});
