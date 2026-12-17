import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import i18n from '../../i18n';
import { testerToolsEnabled } from '../../monetization/coins';
import { colors, radii, spacing, typography } from '../../theme';

type Props = {
  children: ReactNode;
  /** Optional label for logs when several boundaries are nested. */
  name?: string;
};

type State = {
  error: Error | null;
  resetKey: number;
};

function translate(key: string, fallback: string) {
  try {
    const value = i18n.t(key);
    if (!value || value === key) {
      return fallback;
    }
    return String(value);
  } catch {
    return fallback;
  }
}

function Fallback({
  error,
  onRetry,
}: {
  error: Error;
  onRetry: () => void;
}) {
  const title = translate('errorBoundary.title', 'Something went wrong');
  const body = translate(
    'errorBoundary.body',
    'The screen hit an unexpected error. You can try again without closing the app.',
  );
  const retry = translate('errorBoundary.retry', 'Try again');

  return (
    <View style={styles.screen} accessibilityRole="alert">
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        {__DEV__ || testerToolsEnabled() ? (
          <Text style={styles.dev} selectable>
            {error.message}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={retry}
          onPress={onRetry}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>{retry}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Catches render errors so a single screen crash does not blank the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    error: null,
    resetKey: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const label = this.props.name ? `[ErrorBoundary:${this.props.name}]` : '[ErrorBoundary]';
    console.error(label, error, info.componentStack);
  }

  private retry = () => {
    this.setState((prev) => ({
      error: null,
      resetKey: prev.resetKey + 1,
    }));
  };

  render() {
    if (this.state.error) {
      return <Fallback error={this.state.error} onRetry={this.retry} />;
    }
    return <React.Fragment key={this.state.resetKey}>{this.props.children}</React.Fragment>;
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    ...typography.title,
  },
  body: {
    ...typography.subtitle,
  },
  dev: {
    ...typography.subtitle,
    fontSize: 12,
    color: colors.danger,
  },
  button: {
    marginTop: spacing.sm,
    minHeight: 48,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonPressed: {
    backgroundColor: colors.primaryDark,
  },
  buttonText: {
    ...typography.button,
    color: colors.textOnPrimary,
  },
});
