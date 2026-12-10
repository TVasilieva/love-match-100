import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AuthBackButton } from '../components/auth/AuthBackButton';
import { LanguagePicker } from '../components/i18n/LanguagePicker';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { AuthStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme';
import { validateAuth } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'SignUp'>;

export default function SignUpScreen({ navigation }: Props) {
  const { register } = useAuth();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setErrors({});
      setFormError('');
    }, []),
  );

  const mapError = (code?: string) => (code ? t(code) : undefined);

  const onSubmit = async () => {
    const nextErrors = validateAuth({ name, email, password, needName: true });
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) {
      return;
    }
    setLoading(true);
    try {
      const display = name.trim();
      await register(display, email.trim(), password);
    } catch (error) {
      const message = error instanceof Error ? error.message : t('auth.failSignUp');
      setFormError(message.startsWith('validation.') ? t(message) : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <View style={styles.toolbar}>
        <AuthBackButton
          onPress={() => {
            setErrors({});
            setFormError('');
            navigation.navigate('Welcome');
          }}
        />
        <LanguagePicker />
      </View>
      <Text style={styles.title}>{t('auth.signUpTitle')}</Text>
      <Text style={styles.subtitle}>{t('auth.signUpSubtitle')}</Text>
      <Card>
        <TextField
          label={t('auth.displayName')}
          value={name}
          onChangeText={(value) => {
            setName(value);
            setErrors((prev) => ({ ...prev, name: '' }));
            setFormError('');
          }}
          error={mapError(errors.name)}
        />
        <TextField
          label={t('auth.email')}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((prev) => ({ ...prev, email: '' }));
            setFormError('');
          }}
          error={mapError(errors.email)}
        />
        <TextField
          label={t('auth.password')}
          secureTextEntry
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((prev) => ({ ...prev, password: '' }));
            setFormError('');
          }}
          error={mapError(errors.password)}
        />
        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        <Button title={t('auth.submitSignUp')} onPress={onSubmit} loading={loading} />
        <View style={styles.spacer} />
        <Button
          title={t('auth.goSignIn')}
          variant="secondary"
          onPress={() => {
            setErrors({});
            setFormError('');
            navigation.navigate('SignIn');
          }}
        />
        <View style={styles.spacer} />
        <Button title={t('auth.backGuest')} variant="ghost" onPress={() => navigation.navigate('Welcome')} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.subtitle,
    marginBottom: spacing.lg,
    marginTop: 6,
  },
  error: { color: colors.danger, marginBottom: 12 },
  spacer: { height: spacing.sm },
});
