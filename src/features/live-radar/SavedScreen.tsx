import { ActivityIndicator, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';

import { styles } from '../../styles/app.styles';
import type { Event } from '../../types/event';
import { EventCard } from './EventCard';
import { EventDetailsModal } from './EventDetailsModal';
import { useSavedEvents } from './use-saved-events';

export default function SavedScreen() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [savedSubTab, setSavedSubTab] = useState<'Upcoming' | 'Past'>('Upcoming');
  const { savedEvents, canSave, isLoading, error, refresh } = useSavedEvents();
  const events = savedSubTab === 'Upcoming' ? savedEvents : [];
  const emptyState = isLoading ? (
    <ActivityIndicator color="#7A5CFF" style={{ padding: 24 }} />
  ) : error ? (
    <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
      <Text style={styles.emptyText}>Saved events could not be loaded.</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => void refresh()}>
        <Text style={styles.profileSectionAction}>Retry</Text>
      </TouchableOpacity>
    </View>
  ) : !canSave ? (
    <Text style={styles.emptyText}>Sign in to sync your saved events.</Text>
  ) : (
    <Text style={styles.emptyText}>No {savedSubTab.toLowerCase()} saved events found.</Text>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={[styles.tabRow, styles.screenTopInsetSpacing]}>
        {(['Upcoming', 'Past'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.subTab, savedSubTab === tab && styles.subTabActive]}
            onPress={() => setSavedSubTab(tab)}>
            <Text style={[styles.subTabText, savedSubTab === tab && styles.subTabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={events}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <EventCard event={item} onPress={setSelectedEvent} showDate />}
        ListEmptyComponent={emptyState}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void refresh()}
          />
        }
      />
      <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </SafeAreaView>
  );
}
