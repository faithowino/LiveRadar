import { Ionicons } from '@expo/vector-icons';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { styles } from '../../styles/app.styles';

type CategoryIcon = keyof typeof Ionicons.glyphMap;

export const RADAR_CATEGORY_OPTIONS: { label: string; icon: CategoryIcon }[] = [
  { label: 'All', icon: 'compass-outline' },
  { label: 'Music & Nightlife', icon: 'musical-notes' },
  { label: 'Social & Games', icon: 'game-controller' },
  { label: 'Food & Drink', icon: 'restaurant' },
  { label: 'Arts & Culture', icon: 'color-palette' },
  { label: 'LGBTQ+', icon: 'heart' },
  { label: 'Faith & Spirituality', icon: 'sparkles' },
  { label: 'Sports & Outdoors', icon: 'basketball' },
  { label: 'Campus & Talks', icon: 'school' },
  { label: 'Volunteering', icon: 'hand-left' },
];

const LEGACY_CATEGORY_ICONS: Record<string, CategoryIcon> = {
  Music: 'musical-notes',
  Arts: 'color-palette',
  Food: 'restaurant',
  Community: 'game-controller',
  'Sports & Fitness': 'basketball',
};

export function getCategoryIcon(category: string): CategoryIcon {
  return (
    RADAR_CATEGORY_OPTIONS.find((option) => option.label === category)?.icon ??
    LEGACY_CATEGORY_ICONS[category] ??
    'pricetag-outline'
  );
}

type Props = {
  selected: string;
  onChange: (category: string) => void;
};

export function CategoryChips({ selected, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoriesContainer}
    >
      {RADAR_CATEGORY_OPTIONS.map(({ label, icon }) => {
        const isSelected = selected === label;
        const color = isSelected ? '#FFFFFF' : '#656070';
        return (
          <TouchableOpacity
            key={label}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected }}
            style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
            onPress={() => onChange(label)}
          >
            <View style={styles.categoryChipContent}>
              <Ionicons name={icon} size={15} color={color} />
              <Text style={[styles.categoryText, isSelected && styles.categoryTextActive]}>
                {label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
