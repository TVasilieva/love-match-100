import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../i18n/LanguagePicker';
import { CoinBalancePill } from '../shop/CoinBalancePill';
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
  onOpenProfile: () => void;
  onOpenMusic: () => void;
  onOpenHowTo: () => void;
  onOpenShop: () => void;
};

const DRAWER_WIDTH = Math.min(320, Dimensions.get('window').width * 0.86);

const OFF_TRACK = '#D4C8D0';

export function UserMenu({
  userInitial,
  coinLabel,
  onOpenProfile,
  onOpenMusic,
  onOpenHowTo,
  onOpenShop,
}: Props) {
  const { t } = useTranslation();
  const music = useMusic();
  const privacy = usePrivacy();
  const [open, setOpen] = useState(false);
  const slide = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const drawerMotion = useMemo(
    () => ({ transform: [{ translateX: slide }] }),
    [slide],
  );

  useEffect(() => {
    if (!open) {
      slide.setValue(DRAWER_WIDTH);
      return;
    }
    slide.setValue(DRAWER_WIDTH);
    Animated.timing(slide, {
      toValue: 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [open, slide]);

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
        <View style={styles.root}>
          <Pressable style={styles.backdrop} onPress={close} accessibilityRole="button" />
          <Animated.View style={[styles.drawer, drawerMotion]}>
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

            <View style={styles.privacyBlock}>
              <View style={styles.privacyRow}>
                <IconEye
                  size={20}
                  color={colors.primaryDark}
                  off={privacy.hidePartnerName}
                />
                <Text style={styles.privacyLabel}>{t('privacy.hidePartnerName')}</Text>
                <Switch
                  // Default off (show names); remembered after the first toggle.
                  value={privacy.ready ? privacy.hidePartnerName : false}
                  onValueChange={(value) => {
                    music.playKeyClick();
                    void privacy.setHidePartnerName(value);
                  }}
                  trackColor={{ false: OFF_TRACK, true: colors.primary }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={OFF_TRACK}
                />
              </View>
              <Text style={styles.privacyHint}>{t('privacy.hidePartnerNameHint')}</Text>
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

            {Platform.OS === 'android' ? (
              <>
                <View style={styles.exitDivider} />
                <Pressable
                  style={(state: HoverPress) => [styles.item, isHovered(state) && styles.itemHover]}
                  onPress={() => {
                    music.playKeyClick();
                    close();
                    Alert.alert(t('app.exitTitle'), t('app.exitBody'), [
                      { text: t('common.cancel'), style: 'cancel' },
                      {
                        text: t('app.exitYes'),
                        style: 'destructive',
                        onPress: () => {
                          void leaveAppCompletely(music.shutdownForExit);
                        },
                      },
                    ]);
                  }}
                >
                  <Text style={styles.exitText}>{t('app.exitMenu')}</Text>
                </Pressable>
              </>
            ) : null}
          </Animated.View>
        </View>
      </Modal>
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
    width: DRAWER_WIDTH,
    height: '100%',
    backgroundColor: colors.surface,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    zIndex: 2,
    elevation: 28,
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
  privacyBlock: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    gap: 6,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privacyLabel: {
    ...typography.body,
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },
  privacyHint: {
    ...typography.subtitle,
    fontSize: 13,
    lineHeight: 18,
    paddingLeft: 30,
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
