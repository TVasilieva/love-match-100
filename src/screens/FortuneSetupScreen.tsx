import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { SwitchRow } from '../components/ui/SwitchRow';
import { TextField } from '../components/ui/TextField';
import { useMusicActions } from '../context/MusicContext';
import { AppStackParamList } from '../navigation/types';
import { usePersonFormSeed } from '../navigation/usePersonFormSeed';
import { usePersonRoute } from '../navigation/usePersonRoute';
import { useRedirectNotFoundWhen } from '../navigation/useRedirectNotFound';
import { clearGameDraft } from '../storage/gameDraft';
import {
  listHistory,
  listNameSuggestions,
  listPeople,
  rememberNameSelected,
  savePerson,
} from '../storage/store';
import { SavedPerson } from '../storage/types';
import { colors, radii, spacing, typography } from '../theme';
import { HoverPress, isHovered } from '../theme/press';
import { formatDateInput } from '../utils/dateInput';
import { formatBirthDate, validateFortuneDate, validatePerson } from '../utils/validation';

type Props = NativeStackScreenProps<AppStackParamList, 'FortuneSetup'>;

export default function FortuneSetupScreen({ navigation, route }: Props) {
  const personId = route.params?.personId;
  const presetName = route.params?.presetName?.trim();
  const presetAge = route.params?.presetAge;
  const preset =
    !personId && presetName
      ? { name: presetName, age: typeof presetAge === 'number' ? presetAge : undefined }
      : undefined;
  const { person, ready, missing } = usePersonRoute(personId);
  const form = usePersonFormSeed(ready, personId, person, preset);
  const { playKeyClick } = useMusicActions();
  const { t } = useTranslation();
  // Fortune date is per reading only — never taken from a saved partner card.
  const [birthDate, setBirthDate] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [people, setPeople] = useState<SavedPerson[]>([]);
  const [nameFocused, setNameFocused] = useState(false);
  const [keyboardPad, setKeyboardPad] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'ios') {
      return undefined;
    }
    const showEvt = 'keyboardDidShow';
    const hideEvt = 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, (event) => {
      setKeyboardPad(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener(hideEvt, () => setKeyboardPad(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  useRedirectNotFoundWhen(navigation, missing);

  useLayoutEffect(() => {
    navigation.setOptions({ title: t('fortuneSetup.title') });
  }, [navigation, t]);

  useEffect(() => {
    if (!ready || person) {
      return;
    }
    let cancelled = false;
    Promise.all([listNameSuggestions(), listPeople()]).then(
      ([names, saved]) => {
        if (!cancelled) {
          setSuggestions(names);
          setPeople(saved);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [person, ready]);

  const filteredSuggestions = useMemo(() => {
    const query = form.name.trim().toLowerCase();
    const list = suggestions.filter((item) => {
      if (!query) {
        return true;
      }
      return item.toLowerCase().includes(query);
    });
    return list.slice(0, 8);
  }, [form.name, suggestions]);

  const showSuggestions =
    !person && nameFocused && filteredSuggestions.length > 0;

  const mapError = (code?: string) => (code ? t(code) : undefined);

  const clearFieldError = (field: 'name' | 'age' | 'birthDate') => {
    setErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const onChangeDate = (raw: string) => {
    const formatted = formatDateInput(raw);
    setBirthDate(formatted);
    const digitsCount = formatted.replace(/\D/g, '').length;
    if (digitsCount < 8) {
      clearFieldError('birthDate');
      return;
    }
    const check = validateFortuneDate(formatted);
    setErrors((prev) => {
      if (!check.error && !prev.birthDate) {
        return prev;
      }
      const next = { ...prev };
      if (check.error) {
        next.birthDate = check.error;
      } else {
        delete next.birthDate;
      }
      return next;
    });
  };

  const applySuggestion = async (value: string) => {
    playKeyClick();
    form.setName(value);
    clearFieldError('name');
    setNameFocused(false);
    const match = people.find(
      (item) => item.name.trim().toLowerCase() === value.trim().toLowerCase(),
    );
    if (match) {
      form.setAge(String(match.age));
      clearFieldError('age');
      form.setSaveToo(false);
    }
    await rememberNameSelected(value);
    setSuggestions((prev) => [
      value.trim(),
      ...prev.filter((item) => item.toLowerCase() !== value.trim().toLowerCase()),
    ]);
  };

  const start = async () => {
    const result = validatePerson({ name: form.name, age: form.age, birthDate });
    setErrors(result.errors);
    if (Object.keys(result.errors).length || !result.date) {
      return;
    }
    await rememberNameSelected(result.name);
    if (form.saveToo && !person) {
      await savePerson({ name: result.name, age: result.age });
    }
    await clearGameDraft();
    const history = await listHistory();
    navigation.navigate('Game', {
      name: result.name,
      age: result.age,
      birthDate: result.date.toISOString(),
      completedFortunes: history.length,
    });
  };

  if (!ready || missing || !form.seeded) {
    return <Screen withHeader>{null}</Screen>;
  }

  return (
    <Screen withHeader>
      <Text style={styles.subtitle}>{t('fortuneSetup.subtitle')}</Text>
      <Card>
        <View style={styles.nameBlock}>
          <TextField
            label={t('fortuneSetup.name')}
            value={form.name}
            onChangeText={(text) => {
              form.setName(text);
              clearFieldError('name');
            }}
            error={mapError(errors.name)}
            onFocus={() => setNameFocused(true)}
            onBlur={() => {
              // Delay so a suggestion press can register.
              setTimeout(() => setNameFocused(false), 180);
            }}
            autoCorrect={false}
            autoCapitalize="words"
            style={showSuggestions ? styles.nameInputOpen : undefined}
          />
          {showSuggestions ? (
            <View style={styles.suggestBox}>
              {filteredSuggestions.map((item) => (
                <Pressable
                  key={item}
                  onPress={() => {
                    void applySuggestion(item);
                  }}
                  style={(state: HoverPress) => [
                    styles.suggestItem,
                    isHovered(state) && styles.suggestItemHover,
                  ]}
                >
                  <Text style={styles.suggestText}>{item}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
        <TextField
          label={t('fortuneSetup.age')}
          keyboardType="number-pad"
          maxLength={3}
          value={form.age}
          onChangeText={(text) => {
            form.setAge(text.replace(/\D/g, '').slice(0, 3));
            clearFieldError('age');
          }}
          error={mapError(errors.age)}
        />
        <TextField
          label={t('fortuneSetup.fortuneDate')}
          placeholder={formatBirthDate(new Date())}
          value={birthDate}
          onChangeText={onChangeDate}
          keyboardType="number-pad"
          error={mapError(errors.birthDate)}
        />
        <Text style={styles.dateHint}>{t('fortuneSetup.fortuneDateHint')}</Text>
        {!person ? (
          <SwitchRow
            label={t('fortuneSetup.savePartner')}
            hint={t('fortuneSetup.savePartnerHint')}
            value={form.saveToo}
            onValueChange={form.setSaveToo}
          />
        ) : null}
        <Button title={t('fortuneSetup.start')} onPress={start} style={styles.startBtn} />
      </Card>
      {keyboardPad > 0 ? <View style={{ height: keyboardPad }} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...typography.subtitle,
    marginBottom: spacing.md,
  },
  dateHint: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
    marginTop: -4,
    marginBottom: spacing.xs,
  },
  startBtn: {
    marginTop: spacing.sm,
  },
  nameBlock: {
    zIndex: 2,
    elevation: 2,
  },
  nameInputOpen: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  suggestBox: {
    marginTop: -spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 0,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
    overflow: 'hidden',
  },
  suggestItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  suggestItemHover: {
    backgroundColor: colors.primarySoft,
  },
  suggestText: {
    ...typography.body,
    fontWeight: '600',
  },
});
