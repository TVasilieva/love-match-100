import { PressableStateCallbackType } from 'react-native';

export type HoverPress = PressableStateCallbackType & { hovered?: boolean };

export function isHovered(state: HoverPress) {
  return Boolean(state.hovered) || state.pressed;
}
