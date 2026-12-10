import React, { useLayoutEffect, useState } from 'react';
import { Alert, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { TextField } from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { AppStackParamList } from '../navigation/types';
import { deletePerson, savePerson, updatePerson } from '../storage/store';
import { spacing, typography } from '../theme';
import { validatePartner } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'PersonEditor'>;

export default function PersonEditorScreen({ navigation, route }: Props) {
  const existing = route.params.person;
  const { user } = useAuth();
  const { t } = useTranslation();
  const [name, setName] = useState(existing?.name ?? '');
  const [age, setAge] = useState(existing ? String(existing.age) : '');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useLayoutEffect(() => {
    navigation.setOptions({
      title: existing ? t('personEditor.edit') : t('personEditor.new'),
    });
  }, [existing, navigation, t]);

  const mapError = (code?: string) => (code ? t(code) : undefined);

  const onSave = async () => {
    const result = validatePartner({ name, age });
    setErrors(result.errors);
    if (!user || Object.keys(result.errors).length) {
      return;
    }
    if (existing) {
      await updatePerson({
        ...existing,
        name: name.trim(),
        age: result.age,
      });
    } else {
      await savePerson(user.id, { name, age: result.age });
    }
    navigation.goBack();
  };

  const onDelete = () => {
    if (!existing) {
      return;
    }
    Alert.alert(t('personEditor.deleteConfirmTitle'), t('personEditor.deleteConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('personEditor.delete'),
        style: 'destructive',
        onPress: async () => {
          await deletePerson(existing.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen withHeader>
      <Text style={[typography.subtitle, { marginBottom: spacing.lg }]}>
        {t('personEditor.subtitle')}
      </Text>
      <Card>
        <TextField
          label={t('fortuneSetup.name')}
          value={name}
          onChangeText={setName}
          error={mapError(errors.name)}
        />
        <TextField
          label={t('fortuneSetup.age')}
          keyboardType="numeric"
          value={age}
          onChangeText={setAge}
          error={mapError(errors.age)}
        />
        <Button title={t('personEditor.save')} onPress={onSave} />
        {existing ? (
          <Button
            title={t('personEditor.delete')}
            variant="danger"
            onPress={onDelete}
            style={{ marginTop: 10 }}
          />
        ) : null}
      </Card>
    </Screen>
  );
}
