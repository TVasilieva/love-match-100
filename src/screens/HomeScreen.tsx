import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { UserMenu } from '../components/home/UserMenu';
import { AppModal } from '../components/ui/AppModal';
import { AskDisplayNameModal } from '../components/ui/AskDisplayNameModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { IconEdit, IconPlay } from '../components/ui/Icons';
import { Screen } from '../components/ui/Screen';
import { useMusic } from '../context/MusicContext';
import { useWallet } from '../context/WalletContext';
import { usePrivacy } from '../context/PrivacyContext';
import { useLandscape } from '../hooks/useLandscape';
import { AppStackParamList } from '../navigation/types';
import { getDisplayName, setDisplayName } from '../storage/displayName';
import { loadGameDraft, GameDraft } from '../storage/gameDraft';
import { listHistory, listPeople } from '../storage/store';
import { shouldShowHowToPlay } from '../storage/tutorial';
import { FortuneRecord, SavedPerson } from '../storage/types';
import { colors, radii, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { needsDisplayName } from '../utils/displayName';
import { displayPartnerName } from '../utils/maskName';
import { fortuneMeaning } from '../i18n/fortuneCopy';
import { formatStoredDate, formatStoredDateTime } from '../utils/deviceDateTime';

type Props = NativeStackScreenProps<AppStackParamList, 'Home'>;

export default function HomeScreen({ navigation }: Props) {
  const { playKeyClick } = useMusic();
  const wallet = useWallet();
  const privacy = usePrivacy();
  const { t, i18n } = useTranslation();
  const landscape = useLandscape();
  const hideNames = privacy.hidePartnerName;
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [history, setHistory] = useState<FortuneRecord[]>([]);
  const [draft, setDraft] = useState<GameDraft | null>(null);
  const [selected, setSelected] = useState<FortuneRecord | null>(null);
  const [displayName, setDisplayNameState] = useState('');
  const [nameReady, setNameReady] = useState(false);
  const askName = nameReady && needsDisplayName(displayName);
  const tutorialChecked = useRef(false);
  const guideAfterName = useRef(false);

  useFocusEffect(
    useCallback(() => {
      listPeople().then(setPeople);
      listHistory().then(setHistory);
      loadGameDraft().then(setDraft);
      getDisplayName()
        .then(setDisplayNameState)
        .finally(() => setNameReady(true));
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const onBack = () => {
        Alert.alert(t('app.exitTitle'), t('app.exitBody'), [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('app.exitYes'), onPress: () => BackHandler.exitApp() },
        ]);
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
      return () => sub.remove();
    }, [t]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!nameReady || tutorialChecked.current) {
        return;
      }
      if (askName) {
        guideAfterName.current = true;
        return;
      }
      let cancelled = false;
      const delay = guideAfterName.current ? 450 : 50;
      guideAfterName.current = false;
      const timer = setTimeout(() => {
        shouldShowHowToPlay().then((show) => {
          if (cancelled) {
            return;
          }
          tutorialChecked.current = true;
          if (show && navigation.isFocused()) {
            navigation.navigate('HowToPlay');
          }
        });
      }, delay);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [askName, nameReady, navigation]),
  );

  const detailMessage = useMemo(() => {
    if (!selected) {
      return '';
    }
    const live =
      typeof selected.remainingCount === 'number'
        ? fortuneMeaning(i18n.language, selected.remainingCount)
        : null;
    const lines = [
      live?.label ?? selected.label,
      live?.text ?? (selected.meaningText ? selected.meaningText : null),
      live?.extra ? t('result.extra', { text: live.extra }) : null,
      selected.fortuneDate
        ? t('home.historyForDate', {
            date: formatStoredDate(selected.fortuneDate),
          })
        : null,
      t('home.historyDoneAt', {
        date: formatStoredDateTime(selected.createdAt),
      }),
    ];
    return lines.filter(Boolean).join('\n\n');
  }, [i18n.language, selected, t]);

  const partnerLabel = (raw: string) => displayPartnerName(raw, hideNames);

  return (
    <Screen>
      <LinearGradient colors={[colors.bgWarm, colors.bg]} style={styles.hero}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.hello}>{t('home.hello')}</Text>
            <Text style={styles.userName} numberOfLines={1}>
              {askName ? t('askName.placeholder') : displayName}
            </Text>
          </View>
          <UserMenu
            userInitial={(askName ? '?' : displayName.trim()[0] || '?').toUpperCase()}
            coinLabel={wallet.unlimited ? t('coins.unlimitedMark') : String(wallet.coins)}
            onOpenProfile={() => navigation.navigate('Profile')}
            onOpenMusic={() => navigation.navigate('MusicSettings')}
            onOpenHowTo={() => navigation.navigate('HowToPlay')}
            onOpenShop={wallet.openShop}
          />
        </View>
        <Text style={styles.heroText}>{t('home.blurb')}</Text>
      </LinearGradient>

      <View style={[styles.actions, landscape && styles.actionsLandscape]}>
        {draft ? (
          <Button
            title={t('home.continueFortune', { name: partnerLabel(draft.name) })}
            onPress={() => {
              void listHistory().then((history) =>
                navigation.navigate('Game', {
                  name: draft.name,
                  age: draft.age,
                  birthDate: draft.birthDate,
                  completedFortunes: history.length,
                }),
              );
            }}
            style={landscape ? styles.actionBtn : styles.continueBtn}
          />
        ) : null}
        <Button
          title={t('home.newFortune')}
          onPress={() => navigation.navigate('FortuneSetup')}
          style={landscape ? styles.actionBtn : undefined}
        />
        <Button
          title={t('home.addPartner')}
          variant="secondary"
          onPress={() => navigation.navigate('PersonEditor')}
          style={landscape ? styles.actionBtn : styles.addPartnerBtn}
        />
      </View>

      <View style={[styles.columns, landscape && styles.columnsLandscape]}>
        <View style={[styles.column, landscape && styles.columnLandscape]}>
          <Text style={styles.sectionLabel}>{t('home.savedPartners')}</Text>
          {people.length === 0 ? (
            <Card style={styles.block}>
              <Text style={styles.emptyPartners}>{t('home.emptyPartners')}</Text>
            </Card>
          ) : (
            people.map((person) => (
              <View key={person.id} style={styles.person}>
                <View style={styles.personMain}>
                  <Text style={styles.personName}>{partnerLabel(person.name)}</Text>
                  <Text style={styles.personAge}>
                    {person.age} {t('home.years')}
                  </Text>
                </View>
                <View style={styles.personActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.startForPerson')}
                    onPress={() => {
                      playKeyClick();
                      navigation.navigate('FortuneSetup', { personId: person.id });
                    }}
                    style={(state: HoverPress) => [
                      styles.iconBtn,
                      styles.iconBtnPrimary,
                      isHovered(state) && styles.iconBtnPrimaryHover,
                    ]}
                  >
                    <IconPlay size={20} color={colors.textOnPrimary} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('home.edit')}
                    onPress={() => {
                      playKeyClick();
                      navigation.navigate('PersonEditor', { personId: person.id });
                    }}
                    style={(state: HoverPress) => [
                      styles.iconBtn,
                      styles.iconBtnSecondary,
                      isHovered(state) && styles.iconBtnSecondaryHover,
                    ]}
                  >
                    <IconEdit size={20} color={colors.primaryDark} />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={[styles.column, landscape && styles.columnLandscape]}>
          <Text style={[styles.historyTitle, landscape && styles.historyTitleLandscape]}>
            {t('home.lastResults')}
          </Text>
          {history.length === 0 ? (
            <Text style={styles.emptyHistory}>{t('home.emptyHistory')}</Text>
          ) : (
            history.slice(0, 8).map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  playKeyClick();
                  setSelected(item);
                }}
                style={(state: HoverPress) => [
                  styles.history,
                  isHovered(state) && styles.historyHover,
                ]}
              >
                <Text style={styles.personName}>
                  {item.personAge != null
                    ? `${partnerLabel(item.personName)}, ${item.personAge} ${t('home.years')}`
                    : partnerLabel(item.personName)}
                </Text>
                <Text style={styles.historyLabel}>
                  {typeof item.remainingCount === 'number'
                    ? fortuneMeaning(i18n.language, item.remainingCount).label
                    : item.label}
                </Text>
                {item.meaningText || typeof item.remainingCount === 'number' ? (
                  <Text style={styles.historyContext} numberOfLines={2}>
                    {typeof item.remainingCount === 'number'
                      ? fortuneMeaning(i18n.language, item.remainingCount).text
                      : item.meaningText}
                  </Text>
                ) : null}
                {item.fortuneDate ? (
                  <Text style={styles.historyDate}>
                    {t('home.historyForDate', {
                      date: formatStoredDate(item.fortuneDate),
                    })}
                  </Text>
                ) : null}
                <Text style={styles.historyMeta}>
                  {t('home.historyDoneAt', {
                    date: formatStoredDateTime(item.createdAt),
                  })}
                </Text>
              </Pressable>
            ))
          )}
        </View>
      </View>

      <AppModal
        visible={Boolean(selected)}
        title={
          selected
            ? selected.personAge != null
              ? `${partnerLabel(selected.personName)}, ${selected.personAge} ${t('home.years')}`
              : partnerLabel(selected.personName)
            : ''
        }
        message={detailMessage}
        confirmText={t('common.close')}
        onConfirm={() => setSelected(null)}
      />
      <AskDisplayNameModal
        visible={askName}
        initialName=""
        onSave={async (nextName) => {
          await setDisplayName(nextName);
          setDisplayNameState(nextName);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii.xl,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  hello: {
    ...typography.label,
  },
  userName: {
    ...typography.title,
    fontSize: 22,
    lineHeight: 28,
  },
  heroText: {
    ...typography.subtitle,
    marginTop: spacing.sm,
  },
  sectionLabel: {
    ...typography.label,
  },
  emptyPartners: {
    ...typography.subtitle,
  },
  personAge: {
    ...typography.subtitle,
  },
  historyDate: {
    ...typography.subtitle,
  },
  actions: {
    marginBottom: spacing.lg,
  },
  actionsLandscape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'stretch',
  },
  actionBtn: {
    flexGrow: 1,
    minWidth: 180,
    marginTop: 0,
    marginBottom: 0,
  },
  continueBtn: {
    marginBottom: 10,
  },
  addPartnerBtn: {
    marginTop: 10,
    marginBottom: 0,
  },
  columns: {
    gap: 0,
  },
  columnsLandscape: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  column: {
    minWidth: 0,
  },
  columnLandscape: {
    flex: 1,
  },
  historyTitle: {
    ...typography.label,
    marginTop: spacing.lg,
  },
  historyTitleLandscape: {
    marginTop: 0,
  },
  emptyHistory: {
    ...typography.subtitle,
    marginTop: 8,
  },
  block: { marginTop: 8 },
  person: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 14,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  personMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  personName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  personActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnPrimary: {
    backgroundColor: colors.primary,
  },
  iconBtnPrimaryHover: {
    backgroundColor: colors.primaryDark,
  },
  iconBtnSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  iconBtnSecondaryHover: {
    backgroundColor: colors.buttonSecondaryFillHover,
  },
  history: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 2,
  },
  historyHover: {
    backgroundColor: colors.surfaceSoft,
    marginHorizontal: -8,
    paddingHorizontal: 8,
    borderRadius: radii.md,
  },
  historyLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  historyContext: {
    ...typography.subtitle,
    fontSize: 14,
    lineHeight: 20,
  },
  historyMeta: {
    ...typography.subtitle,
    fontSize: 13,
  },
});
