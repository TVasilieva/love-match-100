import React, { useLayoutEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { DigitCell } from '../components/game/DigitCell';
import { AppModal } from '../components/ui/AppModal';
import { Button, ButtonForceState, ButtonVariant } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { IconButton, IconButtonForceState } from '../components/ui/IconButton';
import {
  IconBack,
  IconClose,
  IconEdit,
  IconEye,
  IconForward,
  IconHint,
  IconMore,
  IconPlay,
  IconRedo,
  IconSpeaker,
  IconStar,
  IconUndo,
} from '../components/ui/Icons';
import { InitialSplash } from '../components/ui/InitialSplash';
import { Screen } from '../components/ui/Screen';
import { SwitchRow } from '../components/ui/SwitchRow';
import { TextField } from '../components/ui/TextField';
import { AppStackParamList } from '../navigation/types';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import { colors, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'Gallery'>;

const BUTTON_VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'ghost', 'gold', 'danger'];
const BUTTON_STATES: ButtonForceState[] = ['default', 'hover', 'pressed', 'disabled', 'loading'];
const ICON_STATES: IconButtonForceState[] = ['default', 'hover', 'pressed', 'disabled'];

const ICONS = [
  { key: 'back', node: <IconBack size={22} /> },
  { key: 'undo', node: <IconUndo size={22} /> },
  { key: 'forward', node: <IconForward size={22} /> },
  { key: 'redo', node: <IconRedo size={22} /> },
  { key: 'hint', node: <IconHint size={22} /> },
  { key: 'more', node: <IconMore size={22} /> },
  { key: 'close', node: <IconClose size={22} /> },
  { key: 'play', node: <IconPlay size={22} /> },
  { key: 'edit', node: <IconEdit size={22} /> },
  { key: 'speaker', node: <IconSpeaker size={22} /> },
  { key: 'eye', node: <IconEye size={22} /> },
  { key: 'star', node: <IconStar size={22} /> },
] as const;

function stateLabel(t: (key: string) => string, state: string) {
  return t(`gallery.state.${state}`);
}

export default function GalleryScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const [modal, setModal] = useState(false);
  const [splash, setSplash] = useState(false);
  const [switchOn, setSwitchOn] = useState(true);

  // Catalog is a local/dev tool — never expose it in production builds.
  useRedirectNotFoundWhen(navigation, !__DEV__);

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('gallery.title') });
  }, [navigation, t]);

  if (!__DEV__) {
    return null;
  }

  return (
    <Screen withHeader>
      <Text style={styles.lead}>{t('gallery.lead')}</Text>

      <Card>
        <Button title={t('gallery.initial')} variant="secondary" onPress={() => setSplash(true)} />
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.icons')}</Text>
        <View style={styles.iconRow}>
          {ICONS.map((icon) => (
            <View key={icon.key} style={styles.iconTile}>
              {icon.node}
              <Text style={styles.miniLabel}>{icon.key}</Text>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.iconButtons')}</Text>
        <Text style={styles.caption}>{t('gallery.iconButtonsHeader')}</Text>
        <View style={styles.stateRow}>
          {ICON_STATES.map((state) => (
            <View key={`header-${state}`} style={styles.stateItem}>
              <Text style={styles.miniLabel}>{stateLabel(t, state)}</Text>
              <IconButton
                variant="header"
                accessibilityLabel={state}
                forceState={state}
                onPress={() => undefined}
              >
                <IconMore size={20} color={colors.primaryDark} />
              </IconButton>
            </View>
          ))}
        </View>
        <Text style={styles.caption}>{t('gallery.iconButtonsToolbar')}</Text>
        <View style={styles.stateRow}>
          {ICON_STATES.map((state) => (
            <View key={`toolbar-${state}`} style={styles.stateItem}>
              <Text style={styles.miniLabel}>{stateLabel(t, state)}</Text>
              <IconButton
                variant="toolbar"
                accessibilityLabel={state}
                forceState={state}
                onPress={() => undefined}
              >
                <IconHint size={22} color={colors.primaryDark} />
              </IconButton>
            </View>
          ))}
        </View>
        <Text style={styles.caption}>{t('gallery.gameToolbarIcons')}</Text>
        <View style={styles.stateRow}>
          {(
            [
              { state: 'default' as const, icon: <IconUndo size={22} color={colors.primaryDark} /> },
              { state: 'hover' as const, icon: <IconForward size={22} color={colors.primaryDark} /> },
              { state: 'pressed' as const, icon: <IconHint size={22} color={colors.primaryDark} /> },
              { state: 'disabled' as const, icon: <IconMore size={22} color={colors.primaryDark} /> },
            ] as const
          ).map((item) => (
            <View key={`game-icon-${item.state}`} style={styles.stateItem}>
              <Text style={styles.miniLabel}>{stateLabel(t, item.state)}</Text>
              <IconButton
                variant="toolbar"
                accessibilityLabel={item.state}
                forceState={item.state}
                onPress={() => undefined}
              >
                {item.icon}
              </IconButton>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.buttons')}</Text>
        {BUTTON_VARIANTS.map((variant) => (
          <View key={variant} style={styles.variantBlock}>
            <Text style={styles.caption}>{t(`gallery.variant.${variant}`)}</Text>
            <View style={styles.stack}>
              {BUTTON_STATES.map((state) => (
                <View key={`${variant}-${state}`}>
                  <Text style={styles.miniLabel}>
                    {variant} · {stateLabel(t, state)}
                  </Text>
                  <Button
                    title={t('home.newFortune')}
                    variant={variant}
                    forceState={state}
                    onPress={() => undefined}
                  />
                </View>
              ))}
            </View>
          </View>
        ))}
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.cells')}</Text>
        <Text style={styles.caption}>{t('gallery.cellStates')}</Text>
        <View style={styles.cellGrid}>
          {(
            [
              'default',
              'hover',
              'pressed',
              'selected',
              'hinted',
              'crossed',
              'disabled',
            ] as const
          ).map((state, index) => (
            <View key={state} style={styles.cellItem}>
              <Text style={styles.miniLabel}>{stateLabel(t, state)}</Text>
              <DigitCell
                value={(index % 9) + 1}
                selected={false}
                crossed={false}
                hinted={false}
                forceState={state}
                onPress={() => undefined}
              />
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.field')}</Text>
        <TextField label={t('fortuneSetup.name')} placeholder={t('gallery.fieldPlaceholder')} />
      </Card>

      <Card style={styles.block}>
        <Text style={styles.sectionLabel}>{t('gallery.switch')}</Text>
        <SwitchRow
          label={t('music.master')}
          hint={switchOn ? t('music.on') : t('music.off')}
          value={switchOn}
          onValueChange={setSwitchOn}
        />
      </Card>

      <Card style={styles.block}>
        <Button title={t('gallery.showModal')} variant="secondary" onPress={() => setModal(true)} />
      </Card>

      <Modal visible={splash} animationType="fade" onRequestClose={() => setSplash(false)} statusBarTranslucent>
        <View style={styles.splashHost}>
          <InitialSplash loop />
          <Pressable
            style={styles.splashClose}
            onPress={() => setSplash(false)}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <Text style={styles.splashCloseText}>{t('common.close')}</Text>
          </Pressable>
        </View>
      </Modal>

      <AppModal
        visible={modal}
        title={t('gallery.modalTitle')}
        message={t('gallery.modalBody')}
        onConfirm={() => setModal(false)}
        onCancel={() => setModal(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: {
    ...typography.subtitle,
    marginBottom: spacing.lg,
  },
  splashHost: {
    flex: 1,
  },
  splashClose: {
    position: 'absolute',
    top: 52,
    right: 16,
    zIndex: 2,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  splashCloseText: {
    color: colors.lilacDeep,
    fontWeight: '700',
  },
  sectionLabel: {
    ...typography.label,
  },
  block: { marginTop: spacing.md },
  stack: { gap: 10, marginTop: 8 },
  variantBlock: { marginTop: 14 },
  caption: {
    ...typography.subtitle,
    fontSize: 13,
    marginTop: 8,
    marginBottom: 4,
  },
  miniLabel: {
    ...typography.subtitle,
    fontSize: 12,
    marginBottom: 4,
  },
  iconRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  iconTile: {
    width: 64,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    backgroundColor: colors.surfaceSoft,
    borderRadius: 12,
  },
  stateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  stateItem: {
    alignItems: 'center',
    minWidth: 64,
  },
  cellGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  cellItem: {
    alignItems: 'center',
    minWidth: 72,
  },
});
