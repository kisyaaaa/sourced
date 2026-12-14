import { Text, type TextProps } from 'react-native';

import { colors, type } from '@/ui/theme';

export type TextVariant = keyof typeof type;

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  /** inkMuted: only on bg, paper, butter, lavender, peach or mint (≥ 4.5:1, see theme.ts). */
  muted?: boolean;
  color?: string;
};

/** Text with the Sourced type scale. Font scaling stays on (system text size). */
export function AppText({ variant = 'ui', muted, color, style, ...rest }: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[type[variant], { color: color ?? (muted ? colors.inkMuted : colors.ink) }, style]}
    />
  );
}
