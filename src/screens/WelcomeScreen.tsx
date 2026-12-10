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
import { AuthStackParamList } from '../navigation/types';
import { colors, radii, shadow, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  const { loginGuest } = useAuth();
  const { t } = useTranslation();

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

      <View style={styles.hero}>
        <LinearGradient
          colors={['#FFFFFF', '#FFE8F2', '#EED9FF']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.heroInner}
        >
          <Text style={styles.heart}>♡</Text>
          <Text style={styles.title}>{t('appName')}</Text>
          <Text style={styles.hook}>{t('welcome.hook')}</Text>
          <Text style={styles.support}>{t('welcome.hookSupport')}</Text>
        </LinearGradient>
      </View>

      <Button title={t('welcome.startNow')} onPress={() => loginGuest()} />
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
  hero: {
    marginBottom: spacing.xl,
    borderRadius: radii.xl,
    ...shadow.card,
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
  heart: {
    fontSize: 56,
    color: colors.primary,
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
