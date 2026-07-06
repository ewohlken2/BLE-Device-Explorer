import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {getServiceName} from '../ble/gattNames';
import {colors, radius, spacing, typography} from '../theme';
import type {ServiceRecord} from '../types/ble';

type Props = {
  record: ServiceRecord;
  onPress: () => void;
};

export function ServiceCard({record, onPress}: Props) {
  return (
    <Pressable style={({pressed}) => [styles.card, pressed && styles.cardPressed]} onPress={onPress}>
      <View>
        <Text style={styles.name}>{getServiceName(record.service.uuid)}</Text>
        <Text style={styles.uuid}>{record.service.uuid}</Text>
      </View>
      <View style={styles.countBadge}>
        <Text style={styles.countText}>{record.characteristics.length} chars</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  cardPressed: {
    backgroundColor: colors.panelElevated,
  },
  countBadge: {
    backgroundColor: colors.black,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  countText: {
    color: colors.accent,
    fontSize: typography.small,
    fontWeight: '800',
  },
  name: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '800',
  },
  uuid: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
    marginTop: spacing.xs,
  },
});
