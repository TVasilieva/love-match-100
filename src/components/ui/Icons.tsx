import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '../../theme';

type IconProps = {
  size?: number;
  color?: string;
  strokeWidth?: number;
};

const defaults = {
  size: 24,
  color: colors.primaryDark,
  strokeWidth: 2.6,
};

export function IconBack({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = 2.8,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.5 5L7.5 12l7 7"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconUndo({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8.5 8.5H5v-3.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5.2 8.5a7.5 7.5 0 1 1 1.4 7.2"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconForward({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = 2.8,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9.5 5l7 7-7 7"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconRedo({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15.5 8.5H19v-3.5"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M18.8 8.5a7.5 7.5 0 1 0-1.4 7.2"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconHint({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2l1.15 3.55L16.7 7.9l-3.55 1.15L12 12.6l-1.15-3.55L7.3 7.9l3.55-1.15L12 3.2z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={`${color}22`}
      />
      <Path
        d="M18.2 13.2l.7 2.15 2.15.7-2.15.7-.7 2.15-.7-2.15-2.15-.7 2.15-.7.7-2.15z"
        stroke={color}
        strokeWidth={strokeWidth * 0.85}
        strokeLinejoin="round"
        fill={`${color}18`}
      />
      <Path
        d="M6.4 14.4l.55 1.7 1.7.55-1.7.55-.55 1.7-.55-1.7-1.7-.55 1.7-.55.55-1.7z"
        stroke={color}
        strokeWidth={strokeWidth * 0.85}
        strokeLinejoin="round"
        fill={`${color}18`}
      />
    </Svg>
  );
}

export function IconMore({
  size = defaults.size,
  color = defaults.color,
}: IconProps) {
  const r = 2.15;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="6" cy="12" r={r} fill={color} />
      <Circle cx="12" cy="12" r={r} fill={color} />
      <Circle cx="18" cy="12" r={r} fill={color} />
    </Svg>
  );
}

export function IconClose({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = 2.8,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M7 7l10 10M17 7L7 17"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function IconPlay({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8.5 6.8v10.4L18 12 8.5 6.8z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={`${color}22`}
      />
    </Svg>
  );
}

export function IconEdit({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 16.7V19.5h2.8L18.2 8.6l-2.8-2.8L4.5 16.7z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={`${color}18`}
      />
      <Path
        d="M14.6 6.6l2.8 2.8"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function IconSpeaker({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
  muted = false,
}: IconProps & { muted?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.5 9.5v5h3.2L12.5 18V6L7.7 9.5H4.5z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={`${color}22`}
      />
      {muted ? (
        <Path
          d="M15.2 9.2l5.1 5.1M20.3 9.2l-5.1 5.1"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ) : (
        <>
          <Path
            d="M15.2 9.2c1.15 1.05 1.15 4.55 0 5.6"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <Path
            d="M17.6 7c2.1 1.9 2.1 8.1 0 10"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

export function IconEye({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
  off = false,
}: IconProps & { off?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12} r={2.6} stroke={color} strokeWidth={strokeWidth} />
      {off ? (
        <Path
          d="M4 4l16 16"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      ) : null}
    </Svg>
  );
}

export function IconHelp({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.2} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M9.2 9.2a2.8 2.8 0 1 1 3.6 2.7c-.7.3-1.1.8-1.1 1.5V14"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <Circle cx={11.7} cy={16.6} r={0.9} fill={color} />
    </Svg>
  );
}

export function IconSettings({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Path
        d="M19.2 13.5h-1a2 2 0 0 0-1.6.9l-.5.8a2 2 0 0 1-2.7.7l-.7-.4a2 2 0 0 0-2.4.3l-.6.6a2 2 0 0 1-2.8 0l-.6-.6a2 2 0 0 0-2.4-.3l-.7.4a2 2 0 0 1-2.7-.7l-.5-.8a2 2 0 0 0-1.6-.9h-1a2 2 0 0 1-2-2v-1a2 2 0 0 0-.9-1.6l-.8-.5a2 2 0 0 1-.7-2.7l.4-.7a2 2 0 0 0 .3-2.4l-.6-.6a2 2 0 0 1 0-2.8l.6-.6a2 2 0 0 0-.3-2.4l-.4-.7a2 2 0 0 1 .7-2.7l.8-.5a2 2 0 0 0 .9-1.6v-1a2 2 0 0 1 2-2h1a2 2 0 0 0 1.6-.9l.5-.8a2 2 0 0 1 2.7-.7l.7.4a2 2 0 0 0 2.4-.3l.6-.6a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 0 2.4.3l.7-.4a2 2 0 0 1 2.7.7l.5.8a2 2 0 0 0 1.6.9h1a2 2 0 0 1 2 2v1a2 2 0 0 0 .9 1.6l.8.5a2 2 0 0 1 .7 2.7l-.4.7a2 2 0 0 0-.3 2.4l.6.6a2 2 0 0 1 0 2.8l-.6.6a2 2 0 0 0 .3 2.4l.4.7a2 2 0 0 1-.7 2.7l-.8.5a2 2 0 0 0-.9 1.6v1a2 2 0 0 1-2 2z"
        stroke={color}
        strokeWidth={strokeWidth * 0.92}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconStar({
  size = defaults.size,
  color = defaults.color,
  strokeWidth = defaults.strokeWidth,
}: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.6l2.2 4.6 5.1.7-3.7 3.6.9 5.1L12 15.6 7.5 17.6l.9-5.1L4.7 8.9l5.1-.7L12 3.6z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        fill={`${color}33`}
      />
    </Svg>
  );
}
