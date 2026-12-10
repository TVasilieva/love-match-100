import React, { useLayoutEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { RootParamList } from '../navigation/types';
import { colors, radii, shadow, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<RootParamList, 'NotFound'>;

export default function NotFoundScreen({ navigation }: Props) {
  const { t } = useTranslation();

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('notFound.title') });
  }, [navigation, t]);

  const goHome = () => {
    const root = navigation.getState().routeNames.includes('Home') ? 'Home' : 'Welcome';
    navigation.reset({ index: 0, routes: [{ name: root }] });
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <LinearGradient
          colors={['#FFFFFF', '#FFE8F2', '#EED9FF']}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.heroInner}
        >
          <Text style={styles.code}>404</Text>
          <Text style={styles.title}>{t('notFound.title')}</Text>
          <Text style={styles.body}>{t('notFound.body')}</Text>
        </LinearGradient>
      </View>
      <Button title={t('notFound.home')} onPress={goHome} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginBottom: spacing.xl,
    borderRadius: radii.xl,
    ...shadow.card,
  },
  heroInner: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    gap: 12,
  },
  code: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 2,
  },
  title: {
    ...typography.title,
    fontSize: 28,
    color: colors.lilacDeep,
    textAlign: 'center',
  },
  body: {
    ...typography.subtitle,
    textAlign: 'center',
    maxWidth: 300,
  },
});
