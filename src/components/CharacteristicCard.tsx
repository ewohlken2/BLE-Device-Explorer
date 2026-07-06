import React, {useMemo, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {characteristicKey} from '../ble/utils';
import {getCharacteristicName} from '../ble/gattNames';
import {colors, radius, spacing, typography} from '../theme';
import type {CharacteristicRecord, WriteMode} from '../types/ble';
import {HexWriteModal} from './HexWriteModal';

type Props = {
  serviceUuid: string;
  record: CharacteristicRecord;
  isSubscribed: boolean;
  onRead: () => Promise<void>;
  onSubscribe: () => Promise<void>;
  onUnsubscribe: () => void;
  onWrite: (hex: string, mode: WriteMode) => Promise<void>;
};

function propertyList(record: CharacteristicRecord): string[] {
  const characteristic = record.characteristic;
  const properties = [
    characteristic.isReadable && 'Read',
    characteristic.isWritableWithResponse && 'Write',
    characteristic.isWritableWithoutResponse && 'WriteWithoutResponse',
    characteristic.isNotifiable && 'Notify',
    characteristic.isIndicatable && 'Indicate',
  ].filter(Boolean);

  return properties.length > 0 ? (properties as string[]) : ['No exposed properties'];
}

export function CharacteristicCard({
  serviceUuid,
  record,
  isSubscribed,
  onRead,
  onSubscribe,
  onUnsubscribe,
  onWrite,
}: Props) {
  const [writeVisible, setWriteVisible] = useState(false);
  const [busyAction, setBusyAction] = useState<'read' | 'subscribe' | undefined>();
  const characteristic = record.characteristic;
  const canSubscribe = Boolean(characteristic.isNotifiable || characteristic.isIndicatable);
  const canWrite = Boolean(characteristic.isWritableWithResponse || characteristic.isWritableWithoutResponse);
  const key = useMemo(() => characteristicKey(serviceUuid, characteristic.uuid), [characteristic.uuid, serviceUuid]);

  async function handleRead() {
    setBusyAction('read');
    await onRead();
    setBusyAction(undefined);
  }

  async function handleSubscribe() {
    if (isSubscribed) {
      onUnsubscribe();
      return;
    }

    setBusyAction('subscribe');
    await onSubscribe();
    setBusyAction(undefined);
  }

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.name}>{getCharacteristicName(characteristic.uuid)}</Text>
          <Text style={styles.uuid}>{characteristic.uuid}</Text>
        </View>
        <View style={[styles.statusDot, isSubscribed && styles.statusDotActive]} />
      </View>

      <View style={styles.properties}>
        {propertyList(record).map(property => (
          <View style={styles.propertyPill} key={`${key}-${property}`}>
            <Text style={styles.propertyText}>{property}</Text>
          </View>
        ))}
      </View>

      {record.value ? (
        <View style={styles.valuePanel}>
          <Text style={styles.valueSummary}>{record.value.summary}</Text>
          <Text style={styles.valueDetail}>{record.value.details}</Text>
          <Text style={styles.valueMono}>hex: {record.value.hex || 'empty'}</Text>
          <Text style={styles.valueMono}>bytes: [{record.value.decimal}]</Text>
          {record.value.text ? <Text style={styles.valueMono}>text: {record.value.text}</Text> : null}
        </View>
      ) : (
        <View style={styles.valuePanel}>
          <Text style={styles.valueDetail}>No value read yet</Text>
        </View>
      )}

      <View style={styles.actionRow}>
        <Pressable
          disabled={!characteristic.isReadable || busyAction === 'read'}
          style={[styles.actionButton, !characteristic.isReadable && styles.actionDisabled]}
          onPress={handleRead}>
          <Text style={styles.actionText}>{busyAction === 'read' ? 'Reading' : 'Read'}</Text>
        </Pressable>
        <Pressable
          disabled={!canSubscribe || busyAction === 'subscribe'}
          style={[styles.actionButton, isSubscribed && styles.actionActive, !canSubscribe && styles.actionDisabled]}
          onPress={handleSubscribe}>
          <Text style={styles.actionText}>{isSubscribed ? 'Unsubscribe' : 'Subscribe'}</Text>
        </Pressable>
        <Pressable
          disabled={!canWrite}
          style={[styles.actionButton, !canWrite && styles.actionDisabled]}
          onPress={() => setWriteVisible(true)}>
          <Text style={styles.actionText}>Write Hex</Text>
        </Pressable>
      </View>

      <HexWriteModal
        canWriteWithResponse={Boolean(characteristic.isWritableWithResponse)}
        canWriteWithoutResponse={Boolean(characteristic.isWritableWithoutResponse)}
        visible={writeVisible}
        onClose={() => setWriteVisible(false)}
        onWrite={onWrite}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  actionActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  actionButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    flex: 1,
    padding: spacing.md,
  },
  actionDisabled: {
    opacity: 0.35,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionText: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '900',
  },
  card: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  name: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '900',
  },
  properties: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  propertyPill: {
    backgroundColor: colors.panelSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  propertyText: {
    color: colors.muted,
    fontSize: typography.small,
    fontWeight: '800',
  },
  statusDot: {
    backgroundColor: colors.subtle,
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  statusDotActive: {
    backgroundColor: colors.accent,
  },
  titleBlock: {
    flex: 1,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  uuid: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
    marginTop: spacing.xs,
  },
  valueDetail: {
    color: colors.muted,
    fontSize: typography.small,
    lineHeight: 18,
  },
  valueMono: {
    color: colors.muted,
    fontFamily: typography.mono,
    fontSize: typography.small,
    lineHeight: 18,
  },
  valuePanel: {
    backgroundColor: colors.black,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md,
  },
  valueSummary: {
    color: colors.accent,
    fontSize: typography.body,
    fontWeight: '900',
  },
});
