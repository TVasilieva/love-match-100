import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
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
      // iOS: inset the scroll content instead of padding the whole screen.
      // Padding left a tall pink gap above the number pad.
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, contentStyle]}>{children}</View>
  );

  const avoidKeyboard = Platform.OS === 'ios' && !scroll;

  return (
    <LinearGradient colors={[colors.bgWarm, colors.bg, '#EFE6F7']} style={styles.fill}>
      <SafeAreaView style={styles.fill} edges={edges}>
        {avoidKeyboard ? (
          <KeyboardAvoidingView style={styles.fill} behavior="padding">
            {body}
          </KeyboardAvoidingView>
        ) : (
          body
        )}
      </SafeAreaView>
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
