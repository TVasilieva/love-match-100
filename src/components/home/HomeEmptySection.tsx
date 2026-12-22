import React, { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../ui/Button';
import { colors, radii, spacing, typography } from '../../theme';

type Props = {
  icon: ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function HomeEmptySection({ icon, title, body, actionLabel, onAction }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.icon}>{icon}</View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} variant="secondary" onPress={onAction} style={styles.btn} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 8,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primarySoft,
    gap: 8,
  },
  icon: {
    marginBottom: 2,
  },
  title: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primaryDark,
    textAlign: 'center',
  },
  body: {
    ...typography.subtitle,
    textAlign: 'center',
  },
  btn: {
    alignSelf: 'stretch',
    marginTop: 6,
  },
});