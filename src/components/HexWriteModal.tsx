import React, {useMemo, useState} from 'react';
import {KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {compactHex, hexToBytes} from '../ble/utils';
import {colors, radius, spacing, typography} from '../theme';
import type {WriteMode} from '../types/ble';

type Props = {
  visible: boolean;
  canWriteWithResponse: boolean;
  canWriteWithoutResponse: boolean;
  onClose: () => void;
  onWrite: (hex: string, mode: WriteMode) => Promise<void>;
};

export function HexWriteModal({
  visible,
  canWriteWithResponse,
  canWriteWithoutResponse,
  onClose,
  onWrite,
}: Props) {
  const [hex, setHex] = useState('');
  const [mode, setMode] = useState<WriteMode>(canWriteWithResponse ? 'withResponse' : 'withoutResponse');
  const [isWriting, setIsWriting] = useState(false);

  const validationError = useMemo(() => {
    const clean = compactHex(hex);

    if (clean.length === 0) {
      return 'Enter at least one byte.';
    }

    try {
      hexToBytes(clean);
      return undefined;
    } catch (error) {
      return error instanceof Error ? error.message : 'Invalid hex payload.';
    }
  }, [hex]);

  async function handleWrite() {
    if (validationError) {
      return;
    }

    setIsWriting(true);
    await onWrite(hex, mode);
    setIsWriting(false);
    setHex('');
    onClose();
  }

  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Write Hex Payload</Text>
            <Pressable hitSlop={12} onPress={onClose}>
              <Text style={styles.close}>Close</Text>
            </Pressable>
          </View>

          <TextInput
            autoCapitalize="characters"
            autoCorrect={false}
            multiline
            placeholder="0A FF 10"
            placeholderTextColor={colors.subtle}
            style={styles.input}
            value={hex}
            onChangeText={setHex}
          />
          <Text style={[styles.validation, validationError ? styles.invalid : styles.valid]}>
            {validationError ?? `${hexToBytes(hex).length} byte payload ready`}
          </Text>

          <View style={styles.modeRow}>
            <Pressable
              disabled={!canWriteWithResponse}
              style={[
                styles.modeButton,
                mode === 'withResponse' && styles.modeButtonActive,
                !canWriteWithResponse && styles.modeButtonDisabled,
              ]}
              onPress={() => setMode('withResponse')}>
              <Text style={styles.modeText}>With response</Text>
            </Pressable>
            <Pressable
              disabled={!canWriteWithoutResponse}
              style={[
                styles.modeButton,
                mode === 'withoutResponse' && styles.modeButtonActive,
                !canWriteWithoutResponse && styles.modeButtonDisabled,
              ]}
              onPress={() => setMode('withoutResponse')}>
              <Text style={styles.modeText}>Without response</Text>
            </Pressable>
          </View>

          <Pressable
            disabled={Boolean(validationError) || isWriting}
            style={[styles.writeButton, (validationError || isWriting) && styles.writeButtonDisabled]}
            onPress={handleWrite}>
            <Text style={styles.writeText}>{isWriting ? 'Writing...' : 'Write payload'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  close: {
    color: colors.accent,
    fontSize: typography.body,
    fontWeight: '800',
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  input: {
    backgroundColor: colors.black,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    color: colors.text,
    fontFamily: typography.mono,
    fontSize: typography.body,
    minHeight: 96,
    padding: spacing.lg,
    textAlignVertical: 'top',
  },
  invalid: {
    color: colors.danger,
  },
  modeButton: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    flex: 1,
    padding: spacing.md,
  },
  modeButtonActive: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
  },
  modeButtonDisabled: {
    opacity: 0.35,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modeText: {
    color: colors.text,
    fontSize: typography.small,
    fontWeight: '800',
  },
  overlay: {
    backgroundColor: 'rgba(2, 7, 18, 0.75)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.panel,
    borderColor: colors.border,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.lg,
    padding: spacing.xl,
  },
  title: {
    color: colors.text,
    fontSize: typography.heading,
    fontWeight: '900',
  },
  valid: {
    color: colors.success,
  },
  validation: {
    fontSize: typography.small,
    fontWeight: '700',
  },
  writeButton: {
    alignItems: 'center',
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.lg,
  },
  writeButtonDisabled: {
    opacity: 0.45,
  },
  writeText: {
    color: colors.black,
    fontSize: typography.body,
    fontWeight: '900',
  },
});
