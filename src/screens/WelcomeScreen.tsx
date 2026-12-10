import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { LanguagePicker } from '../components/i18n/LanguagePicker';
import { Button } from '../components/ui/Button';
import { HeaderIconButton } from '../components/ui/HeaderIconButton';
import { useAuth } from '../context/AuthContext';
import { Screen } from '../components/ui/Screen';
import { useLandscape } from '../hooks/useLandscape';
import { AuthStackParamList } from '../navigation/types';
import { colors, radii, shadow, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  const { loginGuest } = useAuth();
  const { t } = useTranslation();
  const landscape = useLandscape();

  return (
    <Screen>
      <View style={styles.topBar}>
        <HeaderIconButton
          accessibilityLabel={t('welcome.saveProgress')}
          onPress={() => navigation.navigate('SignIn')}
          label={t('welcome.saveProgressShort')}
        >
          <Text style={styles.accountIcon}>◎</Text>
        </HeaderIconButton>
        <LanguagePicker />
      </View>

      <View style={[styles.layout, landscape && styles.layoutLandscape]}>
        <View style={[styles.hero, landscape && styles.heroLandscape]}>
          <LinearGradient
            colors={['#FFFFFF', '#FFE8F2', '#EED9FF']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={[styles.heroInner, landscape && styles.heroInnerLandscape]}
          >
            <Text style={[styles.heart, landscape && styles.heartLandscape]}>♡</Text>
            <Text style={styles.title}>{t('appName')}</Text>
            <Text style={styles.hook}>{t('welcome.hook')}</Text>
            <Text style={styles.support}>{t('welcome.hookSupport')}</Text>
          </LinearGradient>
        </View>

        <View style={[styles.cta, landscape && styles.ctaLandscape]}>
          <Button title={t('welcome.startNow')} onPress={() => loginGuest()} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  accountIcon: {
    fontSize: 14,
    color: colors.lilacDeep,
    fontWeight: '700',
  },
  layout: {
    flexGrow: 1,
  },
  layoutLandscape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  hero: {
    marginBottom: spacing.xl,
    borderRadius: radii.xl,
    ...shadow.card,
  },
  heroLandscape: {
    flex: 1.4,
    marginBottom: 0,
  },
  heroInner: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    gap: 12,
  },
  heroInnerLandscape: {
    paddingVertical: 28,
  },
  cta: {},
  ctaLandscape: {
    flex: 1,
    justifyContent: 'center',
  },
  heart: {
    fontSize: 56,
    color: colors.primary,
  },
  heartLandscape: {
    fontSize: 44,
  },
  title: {
    ...typography.title,
    fontSize: 34,
    color: colors.lilacDeep,
  },
  hook: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 28,
    maxWidth: 320,
  },
  support: {
    ...typography.subtitle,
    textAlign: 'center',
    maxWidth: 300,
  },
});
