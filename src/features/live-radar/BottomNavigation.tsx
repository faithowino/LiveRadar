import { Ionicons } from '@expo/vector-icons';
import { Link, usePathname } from 'expo-router';
import { Image, Text, TouchableOpacity, View } from 'react-native';

import { styles } from '../../styles/app.styles';
import { useProfile } from './use-profile';

const tabs = [
  { label: 'Radar', href: '/' as const, icon: 'map-outline' as const },
  { label: 'Explore', href: '/explore' as const, icon: 'search-outline' as const },
  { label: 'Saved', href: '/saved' as const, icon: 'heart-outline' as const },
  { label: 'Profile', href: '/profile' as const, icon: 'person-outline' as const },
];

export default function BottomNavigation() {
  const pathname = usePathname();
  const { attendeeProfile } = useProfile();
  return (
    <View style={styles.tabBar}>
      {tabs.map((tab) => {
        const active =
          pathname === tab.href || (tab.href === '/profile' && pathname.startsWith('/profile/'));
        return (
          <Link key={tab.href} href={tab.href} asChild>
            <TouchableOpacity
              style={styles.tabButton}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {tab.href === '/profile' && attendeeProfile.avatarUri ? (
                <Image
                  source={{ uri: attendeeProfile.avatarUri }}
                  style={styles.tabAvatar}
                  accessibilityLabel="Profile photo"
                />
              ) : (
                <Ionicons name={tab.icon} size={22} color={active ? '#7A5CFF' : '#8A847C'} />
              )}
              <Text style={[styles.tabText, active && styles.activeTabText]}>{tab.label}</Text>
            </TouchableOpacity>
          </Link>
        );
      })}
    </View>
  );
}
