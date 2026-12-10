import React from 'react';
import { ViewStyle } from 'react-native';
import { IconButton } from './IconButton';

type Props = {
  label?: string;
  children: React.ReactNode;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityLabel: string;
  style?: ViewStyle;
};

/** @deprecated Prefer IconButton; kept for existing header call sites. */
export function HeaderIconButton(props: Props) {
  return <IconButton variant="header" {...props} />;
}
