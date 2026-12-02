import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from '../../styles/app.styles';
import type { Event } from '../../types/event';
import { CategoryChips } from './CategoryChips';
import { EventCard } from './EventCard';
import { EventDetailsModal } from './EventDetailsModal';
import { useEvents } from './use-events';
import { eventMatchesBudget, prioritizeEventsByInterest, useProfile } from './use-profile';

export default function ExploreScreen() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const { attendeeProfile } = useProfile();
  const { events: allEvents, categories, categoriesError, error, isLoading, refresh } = useEvents();
  const events = useMemo(
    () =>
      prioritizeEventsByInterest(
        allEvents.filter(
          (event) =>
            (category === 'All' ||
              event.categories?.includes(category) ||
              event.category === category) &&
            eventMatchesBudget(event.priceAmount, attendeeProfile.maxBudget) &&
            `${event.name} ${event.location} ${event.categories?.join(' ') ?? ''} ${event.category}`
              .toLowerCase()
              .includes(query.toLowerCase()),
        ),
        attendeeProfile.interests,
      ),
    [allEvents, attendeeProfile.interests, attendeeProfile.maxBudget, category, query],
  );
  const emptyState = error ? (
    <View style={{ alignItems: 'center', gap: 8, padding: 24 }}>
      <Text style={styles.emptyText}>Events could not be loaded.</Text>
      <TouchableOpacity accessibilityRole="button" onPress={() => void refresh()}>
        <Text style={styles.profileSectionAction}>Retry</Text>
      </TouchableOpacity>
    </View>
  ) : isLoading ? (
    <ActivityIndicator color="#7A5CFF" style={{ padding: 24 }} />
  ) : (
    <Text style={styles.emptyText}>No events found.</Text>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.container}>
        <View style={[styles.exploreHeader, styles.screenTopInsetSpacing]}>
          <TextInput
            style={styles.searchBar}
            placeholder="Search categories or venues..."
            placeholderTextColor="#A0988E"
            value={query}
            onChangeText={setQuery}
          />
          <CategoryChips selected={category} onChange={setCategory} categories={categories} />
        </View>
        {error || categoriesError ? (
          <View style={styles.radarLocationErrorBanner}>
            <Text style={styles.radarLocationErrorText}>
              {error ?? `Categories could not be loaded: ${categoriesError}`}
            </Text>
            <TouchableOpacity accessibilityRole="button" onPress={() => void refresh()}>
              <Text style={styles.profileSectionAction}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={styles.sectionHeading}>Near You</Text>
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <EventCard event={item} onPress={setSelectedEvent} />}
          ListEmptyComponent={emptyState}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={() => void refresh()} />
          }
        />

        <Text style={styles.sectionHeading}>Popular</Text>
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <EventCard event={item} onPress={setSelectedEvent} />}
          ListEmptyComponent={emptyState}
          refreshControl={
            <RefreshControl refreshing={isLoading} onRefresh={() => void refresh()} />
          }
        />

        <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      </View>
    </SafeAreaView>
  );
}
