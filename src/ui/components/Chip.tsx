import {
  Cpu,
  FlaskConical,
  Globe,
  Landmark,
  Palette,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Category } from '@/domain/types';
import { AppText } from '@/ui/components/AppText';
import { categoryColors, colors, radius, size, space } from '@/ui/theme';

export const CATEGORY_META: Record<Category, { label: string; short: string; icon: LucideIcon }> = {
  science: { label: 'Science & mind', short: 'Science', icon: FlaskConical },
  history: { label: 'History', short: 'History', icon: Landmark },
  arts: { label: 'Arts & ideas', short: 'Arts', icon: Palette },
  society: { label: 'Society & economy', short: 'Society', icon: Users },
  technology: { label: 'Technology', short: 'Technology', icon: Cpu },
  planet: { label: 'Planet & space', short: 'Planet', icon: Globe },
};

type ChipProps = {
  label: string;
  icon?: LucideIcon;
  selected?: boolean;
  onPress?: () => void;
  /** Background override (category pastel); default paper. */
  background?: string;
  accessibilityLabel?: string;
};

/** Height 36, pill. Default paper · selected black. Pressable when onPress is set (48 dp target). */
export function Chip({
  label,
  icon: Icon,
  selected,
  onPress,
  background,
  accessibilityLabel,
}: ChipProps) {
  const fg = selected ? colors.onBlack : colors.ink;
  const bg = selected ? colors.black : (background ?? colors.paper);
  const content = (
    <>
      {Icon ? <Icon size={16} color={fg} /> : null}
      <AppText variant="chip" color={fg}>
        {label}
      </AppText>
    </>
  );

  if (!onPress) {
    return (
      <View
        style={[styles.chip, { backgroundColor: bg }]}
        accessible
        accessibilityLabel={accessibilityLabel ?? label}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      hitSlop={(size.minTarget - size.chip) / 2}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: bg, transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Category chip: category pastel + ink text + icon (on a pastel card, pass `onCard` → paper). */
export function CategoryChip({ category, onCard }: { category: Category; onCard?: boolean }) {
  const meta = CATEGORY_META[category];
  return (
    <Chip
      label={meta.label}
      icon={meta.icon}
      background={onCard ? colors.paper : categoryColors[category].pastel}
      accessibilityLabel={`Category: ${meta.label}`}
    />
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    minHeight: size.chip,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
  },
});
