import React, { useLayoutEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { AppModal } from '../components/ui/AppModal';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import { AppStackParamList } from '../navigation/types';
import { usePersonFormSeed } from '../navigation/usePersonFormSeed';
import { usePersonRoute } from '../navigation/usePersonRoute';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import { deletePerson, savePerson, updatePerson } from '../storage/store';
import { spacing, typography } from '../theme';
import { validatePartner } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'PersonEditor'>;

export default function PersonEditorScreen({ navigation, route }: Props) {
  const personId = route.params?.personId;
  const { person, ready, missing } = usePersonRoute(personId);
  const form = usePersonFormSeed(ready, personId, person);
  const { t } = useTranslation();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteOpen, setDeleteOpen] = useState(false);

  useRedirectNotFoundWhen(navigation, missing);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: personId ? t('personEditor.edit') : t('personEditor.new'),
    });
  }, [navigation, personId, t]);

  const mapError = (code?: string) => (code ? t(code) : undefined);

  const onSave = async () => {
    const result = validatePartner({ name: form.name, age: form.age });
    setErrors(result.errors);
    if (Object.keys(result.errors).length) {
      return;
    }
    if (person) {
      await updatePerson({
        ...person,
        name: result.name,
        age: result.age,
      });
    } else {
      await savePerson({ name: result.name, age: result.age });
    }
    navigation.goBack();
  };

  const onDelete = () => {
    if (!person) {
      return;
    }
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!person) {
      return;
    }
    setDeleteOpen(false);
    await deletePerson(person.id);
    navigation.goBack();
  };

  if (!ready || missing || !form.seeded) {
    return <Screen withHeader>{null}</Screen>;
  }

  return (
    <Screen withHeader>
      <Text style={styles.subtitle}>{t('personEditor.subtitle')}</Text>
      <Card>
        <TextField
          label={t('fortuneSetup.name')}
          value={form.name}
          onChangeText={(text) => {
            form.setName(text);
            setErrors((prev) => (prev.name ? { ...prev, name: '' } : prev));
          }}
          error={mapError(errors.name)}
        />
        <TextField
          label={t('fortuneSetup.age')}
          keyboardType="number-pad"
          maxLength={3}
          value={form.age}
          onChangeText={(text) => {
            form.setAge(text.replace(/\D/g, '').slice(0, 3));
            setErrors((prev) => (prev.age ? { ...prev, age: '' } : prev));
          }}
          error={mapError(errors.age)}
        />
        <Button title={t('personEditor.save')} onPress={onSave} />
        {person ? (
          <Button
            title={t('personEditor.delete')}
            variant="danger"
            onPress={onDelete}
            style={styles.deleteBtn}
          />
        ) : null}
      </Card>
      <AppModal
        visible={deleteOpen}
        title={t('personEditor.deleteConfirmTitle')}
        message={t('personEditor.deleteConfirmBody')}
        confirmText={t('personEditor.delete')}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => {
          void confirmDelete();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.subtitle,
    marginBottom: spacing.lg,
  },
  deleteBtn: {
    marginTop: 10,
  },
});
