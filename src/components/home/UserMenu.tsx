import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView, ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../i18n/LanguagePicker';
import { CoinBalancePill } from '../shop/CoinBalancePill';
import { AppModal } from '../ui/AppModal';
import { HeaderIconButton } from '../ui/HeaderIconButton';
import { IconClose, IconEye, IconSpeaker } from '../ui/Icons';
import { useMusic } from '../../context/MusicContext';
import { leaveAppCompletely } from '../../utils/exitApp';
import { usePrivacy } from '../../context/PrivacyContext';
import { colors, radii, spacing, typography } from '../../theme';
import { HoverPress, isHovered } from '../../theme/press';

type Props = {
  userInitial: string;
  coinLabel: string;
  dailyStreakReady?: boolean;
  onOpenDailyStreak?: () => void;
  onOpenProfile: () => void;
  onOpenMusic: () => void;
  onOpenPrivacy: () => void;
  onOpenHowTo: () => void;
  onOpenShop: () => void;
};

export function UserMenu({
  userInitial,
  coinLabel,
  dailyStreakReady = false,
  onOpenDailyStreak,
  onOpenProfile,
  onOpenMusic,
  onOpenPrivacy,
  onOpenHowTo,
  onOpenShop,
}: Props) {
  const { t } = useTranslation();
  const music = useMusic();
  const privacy = usePrivacy();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const drawerWidth = Math.min(320, width * 0.86);
  const [open, setOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const slide = useRef(new Animated.Value(drawerWidth)).current;
  const drawerMotion = useMemo(
    () => ({ transform: [{ translateX: slide }] }),
    [slide],
  );

  useEffect(() => {
    if (!open) {
      slide.setValue(drawerWidth);
      return;
    }
    slide.setValue(drawerWidth);
    Animated.timing(slide, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [drawerWidth, open, slide]);

  const close = () => setOpen(false);

  return (
    <>
      <HeaderIconButton
        accessibilityLabel={t('home.menu')}
        onPress={() => setOpen(true)}
        style={styles.avatar}
      >
        <Text style={styles.avatarText}>{userInitial}</Text>
      </HeaderIconButton>

      {/* animationType="none" so the dimmer is solid from frame 1 (no edit buttons showing through). */}
      <Modal visible={open} transparent animationType="none" onRequestClose={close}>
        <GestureHandlerRootView style={styles.root}>
          <Pressable style={styles.backdrop} onPress={close} accessibilityRole="button" />
          <Animated.View
            style={[
              styles.drawer,
              {
                width: drawerWidth,
                paddingTop: Math.max(insets.top, spacing.md),
                paddingBottom: Math.max(insets.bottom, spacing.md),
                paddingRight: Math.max(insets.right, spacing.md),
              },
              drawerMotion,
            ]}
          >
            <View style={styles.header}>
              <Text style={styles.title}>{t('home.menu')}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                onPress={() => {
                  music.playKeyClick();
                  close();
                }}
                style={(state: HoverPress) => [styles.closeHit, isHovered(state) && styles.itemHover]}
              >
                <IconClose size={22} color={colors.primaryDark} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled={Platform.OS === 'android'}
              showsVerticalScrollIndicator={false}
            >
              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={() => {
                  music.playKeyClick();
                  close();
                  onOpenProfile();
                }}
              >
                <Text style={styles.itemText}>{t('profile.title')}</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>

              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={() => {
                  music.playKeyClick();
                  close();
                  onOpenShop();
                }}
              >
                <Text style={styles.itemText}>{t('coins.menu')}</Text>
                <CoinBalancePill label={coinLabel} size="sm" />
              </Pressable>

              {onOpenDailyStreak ? (
                <Pressable
                  style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                  onPress={() => {
                    music.playKeyClick();
                    close();
                    onOpenDailyStreak();
                  }}
                >
                  <Text style={styles.itemText}>{t('dailyStreak.menu')}</Text>
                  {dailyStreakReady ? (
                    <Text style={styles.menuReady}>{t('dailyStreak.menuReady')}</Text>
                  ) : (
                    <Text style={styles.chevron}>›</Text>
                  )}
                </Pressable>
              ) : null}

              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={() => {
                  music.playKeyClick();
                  close();
                  onOpenHowTo();
                }}
              >
                <Text style={styles.itemText}>{t('tutorial.menuItem')}</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>

              <View style={styles.item}>
                <LanguagePicker variant="row" />
              </View>

              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={async () => {
                  music.playKeyClick();
                  if (music.needsUnlock) {
                    await music.unlockAndPlay();
                  }
                  close();
                  onOpenMusic();
                }}
              >
                <Text style={styles.itemText}>{t('profile.soundSettings')}</Text>
                <IconSpeaker
                  size={20}
                  color={colors.primaryDark}
                  muted={!music.enabled && !music.needsUnlock}
                />
              </Pressable>

              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={() => {
                  music.playKeyClick();
                  close();
                  onOpenPrivacy();
                }}
              >
                <Text style={styles.itemText}>{t('profile.privacy')}</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>

              <Pressable
                style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                onPress={() => {
                  music.playKeyClick();
                  const next = privacy.ready ? !privacy.hidePartnerName : true;
                  void privacy.setHidePartnerName(next);
                }}
                accessibilityRole="switch"
                accessibilityState={{
                  checked: privacy.ready ? privacy.hidePartnerName : false,
                }}
                accessibilityLabel={t('privacy.hidePartnerName')}
              >
                <Text style={styles.itemText}>{t('privacy.hidePartnerName')}</Text>
                <IconEye
                  size={22}
                  color={colors.primaryDark}
                  off={privacy.ready ? privacy.hidePartnerName : false}
                />
              </Pressable>

              {Platform.OS === 'android' ? (
                <>
                  <View style={styles.exitDivider} />
                  <Pressable
                    style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                    onPress={() => {
                      music.playKeyClick();
                      close();
                      setExitOpen(true);
                    }}
                  >
                    <Text style={styles.exitText}>{t('app.exitMenu')}</Text>
                  </Pressable>
                </>
              ) : null}
            </ScrollView>
          </Animated.View>
        </GestureHandlerRootView>
      </Modal>
      <AppModal
        visible={exitOpen}
        title={t('app.exitTitle')}
        message={t('app.exitBody')}
        confirmText={t('app.exitYes')}
        onCancel={() => setExitOpen(false)}
        onConfirm={() => {
          setExitOpen(false);
          void leaveAppCompletely(music.shutdownForExit);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  avatar: {
    minWidth: 40,
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  avatarText: {
    color: colors.textOnPrimary,
    fontWeight: '700',
    fontSize: 16,
  },
  root: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    zIndex: 1000,
    elevation: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(58, 42, 56, 0.55)',
    zIndex: 1,
  },
  drawer: {
    height: '100%',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    zIndex: 2,
    elevation: 28,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
  },
  closeHit: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: radii.md,
  },
  itemHover: {
    backgroundColor: colors.surfaceSoft,
  },
  itemText: {
    ...typography.body,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 22,
    color: colors.primaryDark,
    fontWeight: '700',
  },
  menuReady: {
    ...typography.label,
    color: colors.primaryDark,
    fontSize: 14,
  },
  exitDivider: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  exitText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
