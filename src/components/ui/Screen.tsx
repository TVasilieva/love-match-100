import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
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

function ScreenBase({ children, scroll = true, underHeader }: BaseProps) {
  const landscape = useLandscape();
  // Stack screens already sit below the native header — top safe-area padding
  // only leaves a fixed pink band that never scrolls away.
  const edges: Edge[] = underHeader
    ? ['left', 'right', 'bottom']
    : ['top', 'left', 'right', 'bottom'];
  const contentStyle = [
    styles.content,
    landscape && styles.contentLandscape,
    underHeader && styles.contentUnderHeader,
    underHeader && landscape && styles.contentUnderHeaderLandscape,
  ];

  const body = scroll ? (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={contentStyle}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      nestedScrollEnabled={Platform.OS === 'android'}
      // Inset scroll content when the keyboard opens so the focused field and
      // actions stay above the number pad (iOS and Android).
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, contentStyle]}>{children}</View>
  );

  const avoidKeyboard = Platform.OS === 'ios' && !scroll;
  const inset = (
    <SafeAreaView style={styles.fill} edges={edges}>
      {avoidKeyboard ? (
        <KeyboardAvoidingView style={styles.fill} behavior="padding">
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );

  if (underHeader) {
    return <View style={[styles.fill, styles.underHeaderBg]}>{inset}</View>;
  }

  return (
    <LinearGradient colors={[colors.bgWarm, colors.bg, '#EFE6F7']} style={styles.fill}>
      {inset}
    </LinearGradient>
  );
}

function ScreenWithHeader(props: Props) {
  // Do not use useHeaderHeight() — it throws if the native header layout has not mounted yet.
  // Auto-opening How To Play on first Home visit used to crash release builds here.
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
  underHeaderBg: {
    backgroundColor: colors.bg,
  },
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
    minWidth: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  contentUnderHeader: {
    paddingTop: spacing.sm,
  },
  contentUnderHeaderLandscape: {
    paddingTop: spacing.sm,
  },
});