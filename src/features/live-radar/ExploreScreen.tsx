import { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAMPLE_EVENTS } from '../../data/sample-events';
import { styles } from '../../styles/app.styles';
import type { Event } from '../../types/event';
import { CategoryChips } from './CategoryChips';
import { EventCard } from './EventCard';
import { EventDetailsModal } from './EventDetailsModal';
import { eventMatchesBudget, prioritizeEventsByInterest, useProfile } from './use-profile';

export default function ExploreScreen() {
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const { attendeeProfile } = useProfile();
  const events = useMemo(
    () =>
      prioritizeEventsByInterest(
        SAMPLE_EVENTS.filter(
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
    [attendeeProfile.interests, attendeeProfile.maxBudget, category, query],
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.container}>
        <View style={styles.exploreHeader}>
          <Text style={styles.headerTitle}>Explore</Text>
          <TextInput
            style={styles.searchBar}
            placeholder="Search categories or venues..."
            placeholderTextColor="#A0988E"
            value={query}
            onChangeText={setQuery}
          />
          <CategoryChips selected={category} onChange={setCategory} />
        </View>

        <Text style={styles.sectionHeading}>Near You</Text>
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <EventCard event={item} onPress={setSelectedEvent} />}
          ListEmptyComponent={<Text style={styles.emptyText}>No events found.</Text>}
        />

        <Text style ={styles.sectionHeading}>Popular</Text>
        <FlatList
          data = {events}
          keyExtractor = {(item) => item.id}
          renderItem = {({item}) => <EventCard event = {item} onPress = {setSelectedEvent} />}
          ListEmptyComponent = {<Text style = {styles.emptyText}>No events found.</Text>}
        />
      
        
        <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      </View>
    </SafeAreaView>
  );
}
