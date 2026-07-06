import React, {useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {colors, radius, spacing, typography} from '../theme';
import type {LogEntry} from '../types/ble';

type Props = {
  logs: LogEntry[];
  onClear: () => void;
};

function levelColor(level: LogEntry['level']): string {
  switch (level) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'error':
      return colors.danger;
    default:
      return colors.scan;
  }
}

export function OperationLog({logs, onClear}: Props) {
  const [expanded, setExpanded] = useState(false);
  const visibleLogs = expanded ? logs : logs.slice(0, 3);

  return (
    <View style={styles.container}>
      <Pressable style={styles.header} onPress={() => setExpanded(previous => !previous)}>
        <Text style={styles.title}>Operation Log</Text>
        <Text style={styles.toggle}>{expanded ? 'Collapse' : `Show ${logs.length}`}</Text>
      </Pressable>

      {expanded ? (
        <View style={styles.clearRow}>
          <Pressable onPress={onClear}>
            <Text style={styles.clearText}>Clear log</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView style={expanded ? styles.expandedLog : undefined} nestedScrollEnabled>
        {visibleLogs.length === 0 ? (
          <Text style={styles.empty}>BLE events will appear here.</Text>
        ) : (
          visibleLogs.map(log => (
            <View style={styles.logRow} key={log.id}>
              <Text style={styles.time}>{log.timestamp}</Text>
              <View style={[styles.levelDot, {backgroundColor: levelColor(log.level)}]} />
              <Text style={styles.message}>{log.message}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  clearRow: {
    alignItems: 'flex-end',
  },
  clearText: {
    color: colors.accent,
    fontSize: typography.small,
    fontWeight: '900',
  },
  container: {
    backgroundColor: colors.black,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  empty: {
    color: colors.subtle,
    fontSize: typography.small,
  },
  expandedLog: {
    maxHeight: 260,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelDot: {
    borderRadius: 4,
    height: 8,
    marginTop: 4,
    width: 8,
  },
  logRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  message: {
    color: colors.muted,
    flex: 1,
    fontSize: typography.small,
    lineHeight: 18,
  },
  time: {
    color: colors.subtle,
    fontFamily: typography.mono,
    fontSize: typography.small,
    width: 74,
  },
  title: {
    color: colors.text,
    fontSize: typography.body,
    fontWeight: '900',
  },
  toggle: {
    color: colors.accent,
    fontSize: typography.small,
    fontWeight: '900',
  },
});
