import React, { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useMusicActions } from '../../context/MusicContext';
import { formatBirthDate } from '../../utils/validation';
import { colors, radii } from '../../theme';
import { BaseCalendarModal } from './BaseCalendarModal';
import { IconCalendar } from './Icons';
import { TextField } from './TextField';

type Props = {
  label: string;
  value: string;
  placeholder?: string;
  error?: string;
  onChangeText: (formatted: string) => void;
};

export function BaseCalendarField({ label, value, placeholder, error, onChangeText }: Props) {
  const { t } = useTranslation();
  const { playKeyClick } = useMusicActions();
  const [calendarOpen, setCalendarOpen] = useState(false);

  const openCalendar = () => {
    playKeyClick();
    setCalendarOpen(true);
  };

  return (
    <>
      <TextField
        label={label}
        placeholder={placeholder ?? formatBirthDate(new Date())}
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        error={error}
        endAdornment={
          <Pressable
            onPress={openCalendar}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('baseCalendar.open')}
            style={({ pressed }) => [styles.iconHit, pressed && styles.iconHitPressed]}
          >
            <IconCalendar size={22} color={colors.primaryDark} />
          </Pressable>
        }
      />
      <BaseCalendarModal
        visible={calendarOpen}
        selected={value}
        onClose={() => setCalendarOpen(false)}
        onSelect={onChangeText}
      />
    </>
  );
}

const styles = StyleSheet.create({
  iconHit: {
    padding: 6,
    borderRadius: radii.sm,
  },
  iconHitPressed: {
    backgroundColor: colors.surfaceSoft,
    opacity: 0.85,
  },
});