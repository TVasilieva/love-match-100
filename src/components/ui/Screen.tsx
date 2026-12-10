import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { LinearGradient } from 'expo-linear-gradient';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { useLandscape } from '../../hooks/useLandscape';
import { colors, spacing } from '../../theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Skip top inset when a native stack header is already shown */
  withHeader?: boolean;
};

type BaseProps = Props & { underHeader: boolean };

function ScreenBase({ children, scroll = true, withHeader = false, underHeader }: BaseProps) {
  const landscape = useLandscape();
  // Keep top edge so content never hides under status bar when the host
  // draws the scene under a stack header.
  const edges: Edge[] = ['top', 'left', 'right', 'bottom'];
  const contentStyle = [
    styles.content,
    landscape && styles.contentLandscape,
    underHeader && (Platform.OS === 'web' ? styles.contentUnderHeaderWeb : styles.contentUnderHeader),
    underHeader && landscape && styles.contentUnderHeaderLandscape,
  ];

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={contentStyle}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, contentStyle]}>{children}</View>
  );

  return (
    <LinearGradient colors={[colors.bgWarm, colors.bg, '#EFE6F7']} style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={edges}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={withHeader ? (landscape ? 48 : 64) : 0}
        >
          {body}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function ScreenWithHeader(props: Props) {
  // Touch the hook so layout stays in sync with the stack header on web hosts.
  useHeaderHeight();
  return <ScreenBase {...props} withHeader underHeader />;
}

export function Screen(props: Props) {
  if (props.withHeader) {
    return <ScreenWithHeader {...props} />;
  }
  return <ScreenBase {...props} underHeader={false} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.lg,
    flexGrow: 1,
  },
  contentLandscape: {
    maxWidth: 920,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  contentUnderHeader: {
    paddingTop: spacing.lg + spacing.xl,
  },
  contentUnderHeaderWeb: {
    paddingTop: spacing.lg + 56,
  },
  contentUnderHeaderLandscape: {
    paddingTop: spacing.md + 8,
  },
});
