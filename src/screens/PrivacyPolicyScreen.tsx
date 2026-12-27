import React from 'react';
import { Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { getPrivacyPolicyUrl } from '../constants/legal';
import { Button } from '../components/ui/Button';
import { Screen } from '../components/ui/Screen';
import { AppStackParamList } from '../navigation/types';
import { spacing, typography } from '../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'PrivacyPolicy'>;

export default function PrivacyPolicyScreen(_props: Props) {
  const { t, i18n } = useTranslation();

  return (
    <Screen withHeader>
      <ScrollView>
        <Text style={styles.title}>{t('legal.privacyTitle')}</Text>
        <Text style={styles.date}>{t('legal.updated')}</Text>
        <Text style={styles.body}>{t('legal.summary')}</Text>
        <Text style={styles.body}>{t('legal.localData')}</Text>
        <Text style={styles.body}>{t('legal.noServer')}</Text>
        <Text style={styles.body}>{t('legal.contact')}</Text>
        <Button
          title={t('legal.openWeb')}
          variant="secondary"
          onPress={() =>
            Linking.openURL(getPrivacyPolicyUrl(i18n.language)).catch(() => undefined)
          }
          style={styles.openWebBtn}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.title,
  },
  date: {
    ...typography.subtitle,
    marginTop: 6,
    marginBottom: spacing.lg,
  },
  body: {
    ...typography.body,
    marginBottom: spacing.md,
  },
  openWebBtn: {
    marginTop: spacing.lg,
  },
});
