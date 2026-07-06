import React from 'react';
import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {getServiceName} from '../ble/gattNames';
import {characteristicKey} from '../ble/utils';
import {useBle} from '../ble/BleProvider';
import {CharacteristicCard} from '../components/CharacteristicCard';
import {OperationLog} from '../components/OperationLog';
import {colors, radius, spacing, typography} from '../theme';

type Props = {
  onBack: () => void;
};

export function ServiceDetailScreen({onBack}: Props) {
  const {
    selectedService,
    activeSubscriptions,
    logs,
    clearLog,
    clearSelectedService,
    readCharacteristic,
    subscribeToCharacteristic,
    unsubscribeFromCharacteristic,
    writeHexToCharacteristic,
  } = useBle();

  function handleBack() {
    clearSelectedService();
    onBack();
  }

  if (!selectedService) {
    return (
      <View style={styles.missingState}>
        <Text style={styles.emptyTitle}>No service selected</Text>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <Text style={styles.backButtonText}>Back to services</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={styles.content}
      data={selectedService.characteristics}
      keyExtractor={item => item.characteristic.uuid}
      ListHeaderComponent={
        <View style={styles.headerStack}>
          <View style={styles.navRow}>
            <Pressable onPress={handleBack}>
              <Text style={styles.navAction}>Services</Text>
            </Pressable>
          </View>

          <View style={styles.servicePanel}>
            <Text style={styles.kicker}>GATT Service</Text>
            <Text style={styles.title}>{getServiceName(selectedService.service.uuid)}</Text>
            <Text style={styles.uuid}>{selectedService.service.uuid}</Text>
          </View>

          <OperationLog logs={logs} onClear={clearLog} />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Characteristics</Text>
            <Text style={styles.sectionMeta}>{selectedService.characteristics.length} discovered</Text>
          </View>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No characteristics</Text>
          <Text style={styles.emptyText}>This service did not expose readable, writable, or notifiable characteristics.</Text>
        </View>
      }
      renderItem={({item}) => {
        const key = characteristicKey(selectedService.service.uuid, item.characteristic.uuid);

        return (
          <CharacteristicCard
            isSubscribed={Boolean(activeSubscriptions[key])}
            record={item}
            serviceUuid={selectedService.service.uuid}
            onRead={() => readCharacteristic(selectedService.service.uuid, item.characteristic.uuid)}
            onSubscribe={() => subscribeToCharacteristic(selectedService.service.uuid, item.characteristic.uuid)}
            onUnsubscribe={() => unsubscribeFromCharacteristic(selectedService.service.uuid, item.characteristic.uuid)}
            onWrite={(hex, mode) => writeHexToCharacteristic(selectedService.service.uuid, item.characteristic.uuid, hex, mode)}
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  backButtonText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '900',
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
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
  headerStack: {
    gap: spacing.lg,
  },
  kicker: {
    color: colors.accent,
    fontFamily: typography.mono,
    fontSize: typography.small,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  missingState: {
    backgroundColor: colors.background,
    flex: 1,
    gap: spacing.lg,
    justifyContent: 'center',
    padding: spacing.xl,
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
  servicePanel: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  title: {
    color: colors.text,
    fontSize: typography.title,
    fontWeight: '900',
  },
  uuid: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
  },
});
