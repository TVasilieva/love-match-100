import React, { forwardRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { colors, radii, spacing, typography } from '../../theme';

export type TextInputHandle = React.ElementRef<typeof TextInput>;

type Props = TextInputProps & {
  label?: string;
  error?: string;
  /** Less bottom margin when embedded in modals */
  compact?: boolean;
  /** Names: no spell-check underlines or autofill suggestions */
  plainName?: boolean;
};

export const TextField = forwardRef<TextInputHandle, Props>(function TextField(
  {
    label,
    error,
    compact,
    plainName,
    style,
    autoCorrect,
    spellCheck,
    autoComplete,
    textContentType,
    keyboardType,
    onBlur,
    onFocus,
    onChangeText,
    value,
    ...rest
  },
  ref,
) {
  const [collapsedSelection, setCollapsedSelection] = useState<
    { start: number; end: number } | undefined
  >(undefined);

  const clearSelectionMark = () => {
    const len = typeof value === 'string' ? value.length : 0;
    setCollapsedSelection({ start: len, end: len });
  };

  // No app click SFX here — iOS keyboard already plays its own key sounds.
  return (
    <View style={[styles.wrap, compact ? styles.wrapCompact : null]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(text) => {
          setCollapsedSelection(undefined);
          onChangeText?.(text);
        }}
        onFocus={(event) => {
          setCollapsedSelection(undefined);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          clearSelectionMark();
          onBlur?.(event);
        }}
        selection={collapsedSelection}
        placeholderTextColor={colors.textPlaceholder}
        style={[styles.input, error ? styles.inputError : null, style]}
        autoCorrect={plainName ? false : (autoCorrect ?? false)}
        spellCheck={plainName ? false : (spellCheck ?? false)}
        autoComplete={plainName ? 'off' : (autoComplete ?? 'off')}
        textContentType={plainName ? 'none' : (textContentType ?? 'none')}
        keyboardType={plainName ? 'ascii-capable' : keyboardType}
        underlineColorAndroid="transparent"
        importantForAutofill="no"
        {...rest}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
    marginBottom: spacing.md,
  },
  wrapCompact: {
    marginBottom: 0,
  },
  label: {
    ...typography.label,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.text,
    textDecorationLine: 'none',
    ...Platform.select({
      web: {
        outlineWidth: 0,
        outlineStyle: 'solid',
        outlineColor: 'transparent',
      },
      default: {},
    }),
  },
  inputError: {
    borderColor: colors.danger,
  },
  error: {
    color: colors.danger,
    fontSize: 12,
  },
});