import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { LinearGradient } from 'expo-linear-gradient';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '../../theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  /** Skip top inset when a native stack header is already shown */
  withHeader?: boolean;
};

type BaseProps = Props & { headerPad: number };

function ScreenBase({ children, scroll = true, withHeader = false, headerPad }: BaseProps) {
  // Keep top edge so content never hides under status bar when the host
  // draws the scene under a stack header.
  const edges: Edge[] = ['top', 'left', 'right', 'bottom'];

  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: spacing.lg + headerPad }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, styles.content, { paddingTop: spacing.lg + headerPad }]}>
      {children}
    </View>
  );

  return (
    <LinearGradient colors={[colors.bgWarm, colors.bg, '#EFE6F7']} style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={edges}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={withHeader ? 64 : 0}
        >
          {body}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function ScreenWithHeader(props: Props) {
  const headerHeight = useHeaderHeight();
  // Prefer visible content: some hosts draw the scene under the stack header.
  const headerPad = Platform.OS === 'web' ? Math.max(headerHeight, 56) : spacing.xl;
  return <ScreenBase {...props} withHeader headerPad={headerPad} />;
}

export function Screen(props: Props) {
  if (props.withHeader) {
    return <ScreenWithHeader {...props} />;
  }
  return <ScreenBase {...props} headerPad={0} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg, flexGrow: 1 },
});
