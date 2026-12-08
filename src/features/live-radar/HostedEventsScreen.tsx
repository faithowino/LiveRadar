import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from '../../styles/app.styles';
import {
  useProfile,
  type HostEventAge,
  type HostEvent,
  type HostEventStatus,
} from './use-profile';
import { useEvents } from './use-events';

type EventPriceType = 'free' | 'paid';

type EventDraft = Omit<
  Pick<
    HostEvent,
    | 'title'
    | 'category'
    | 'additionalCategories'
    | 'perk'
    | 'priceAmount'
    | 'age'
    | 'dateLabel'
    | 'time'
    | 'venue'
    | 'location'
    | 'imageUri'
    | 'description'
    | 'status'
    | 'checkInsEnabled'
  >,
  'priceAmount'
> & { priceAmount: string; priceType: EventPriceType };

const EMPTY_DRAFT: EventDraft = {
  title: '',
  category: 'Community',
  additionalCategories: [],
  perk: '',
  priceAmount: '',
  priceType: 'free',
  age: 'All ages',
  dateLabel: '',
  time: '',
  venue: '',
  location: '',
  imageUri: null,
  description: '',
  status: 'upcoming',
  checkInsEnabled: false,
};

const EVENT_AGE_OPTIONS: HostEventAge[] = ['All ages', '18+', '21+'];

const EVENT_STATUSES: { value: HostEventStatus; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'past', label: 'Past' },
];

export default function HostedEventsScreen() {
  const { hostProfile, hostedEvents, updateHostProfile, updateHostedEvents } = useProfile();
  const { categories, categoriesError } = useEvents();
  const [selectedTab, setSelectedTab] = useState<'active' | 'past'>('active');
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EventDraft>({ ...EMPTY_DRAFT });
  const [allTimeMetricsVisible, setAllTimeMetricsVisible] = useState(false);
  const [locationSearchConfirmed, setLocationSearchConfirmed] = useState(false);
  const [locationSearchMessage, setLocationSearchMessage] = useState('');

  const ownedEvents = hostedEvents.filter((event) => hostProfile.hostedEventIds.includes(event.id));
  const isDemoVerified = hostProfile.isVerified && hostProfile.verificationMode === 'demo';
  const eventsForTab = ownedEvents.filter((event) =>
    selectedTab === 'active' ? event.status !== 'past' : event.status === 'past',
  );
  const totals = ownedEvents.reduce(
    (metrics, event) => ({
      mapViews: metrics.mapViews + event.mapViews,
      saves: metrics.saves + event.saves,
      directions: metrics.directions + event.directions,
    }),
    { mapViews: 0, saves: 0, directions: 0 },
  );

  const startNewEvent = () => {
    setEditingEventId(null);
    setDraft({ ...EMPTY_DRAFT });
    setLocationSearchConfirmed(false);
    setLocationSearchMessage('');
    setEditorVisible(true);
  };

  const editEvent = (event: HostEvent) => {
    setEditingEventId(event.id);
    setDraft({
      title: event.title,
      category: event.category,
      additionalCategories: event.additionalCategories ?? [],
      perk: event.perk,
      priceAmount: String(event.priceAmount),
      priceType: event.priceAmount === 0 ? 'free' : 'paid',
      age: event.age,
      dateLabel: event.dateLabel,
      time: event.time,
      venue: event.venue,
      location: event.location,
      imageUri: event.imageUri,
      description: event.description,
      status: event.status,
      checkInsEnabled: event.checkInsEnabled,
    });
    setLocationSearchConfirmed(false);
    setLocationSearchMessage('');
    setEditorVisible(true);
  };

  const saveEvent = () => {
    const { priceType, ...eventDraft } = draft;
    const enteredPrice = Number(draft.priceAmount);
    const priceAmount = priceType === 'free' ? 0 : enteredPrice;
    if (
      !draft.title.trim() ||
      !draft.dateLabel.trim() ||
      !draft.venue.trim() ||
      !draft.location.trim()
    ) {
      Alert.alert(
        'Missing event details',
        'Add an event name, date, venue, and searchable location before saving.',
      );
      return;
    }

    if (
      priceType === 'paid' &&
      (!/^\d+$/.test(draft.priceAmount) ||
        !Number.isSafeInteger(enteredPrice) ||
        enteredPrice <= 0)
    ) {
      Alert.alert('Invalid price', 'Enter a whole-dollar price greater than $0, or choose Free.');
      return;
    }

    if (!locationSearchConfirmed) {
      Alert.alert(
        'Check the location',
        'Search this location on Google Maps before saving the event.',
      );
      return;
    }

    if (editingEventId) {
      updateHostedEvents(
        hostedEvents.map((event) =>
          event.id === editingEventId
            ? {
                ...event,
                ...eventDraft,
                title: draft.title.trim(),
                category: draft.category.trim() || 'Community',
                perk: draft.perk.trim(),
                priceAmount,
                dateLabel: draft.dateLabel.trim(),
                time: draft.time.trim(),
                venue: draft.venue.trim(),
                location: draft.location.trim(),
                imageUri: draft.imageUri,
                description: draft.description.trim(),
              }
            : event,
        ),
      );
    } else {
      const eventId = `host-event-${Date.now()}`;
      const event: HostEvent = {
        id: eventId,
        ...eventDraft,
        title: draft.title.trim(),
        category: draft.category.trim() || 'Community',
        perk: draft.perk.trim(),
        priceAmount,
        dateLabel: draft.dateLabel.trim(),
        time: draft.time.trim(),
        venue: draft.venue.trim(),
        location: draft.location.trim(),
        description: draft.description.trim(),
        mapViews: 0,
        saves: 0,
        directions: 0,
        checkIns: 0,
      };
      updateHostedEvents([...hostedEvents, event]);
      updateHostProfile({ hostedEventIds: [...hostProfile.hostedEventIds, eventId] });
    }

    setEditorVisible(false);
  };

  const searchLocationOnGoogleMaps = async (location: string) => {
    const query = location.trim();
    if (!query) {
      Alert.alert('Location required', 'Enter an address or place before searching Google Maps.');
      return false;
    }

    try {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
      await Linking.openURL(url);
      setLocationSearchConfirmed(true);
      setLocationSearchMessage('Google Maps search opened. Confirm the location before saving.');
      return true;
    } catch {
      setLocationSearchConfirmed(false);
      setLocationSearchMessage('Google Maps could not be opened. Check the address and try again.');
      Alert.alert('Could not open Google Maps', 'Please try the location search again.');
      return false;
    }
  };

  const searchSavedEventLocation = async (location: string) => {
    try {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
      await Linking.openURL(url);
    } catch {
      Alert.alert('Could not open Google Maps', 'Please try opening this event location again.');
    }
  };

  const chooseEventPoster = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setDraft((current) => ({ ...current, imageUri: result.assets[0].uri }));
      }
    } catch {
      Alert.alert('Could not open photos', 'Please try selecting an event poster again.');
    }
  };

  const repeatNextWeek = (event: HostEvent) => {
    const repeatedEventId = `${event.id}-repeat-${Date.now()}`;
    const repeatedEvent: HostEvent = {
      ...event,
      id: repeatedEventId,
      dateLabel: `Next week · ${event.dateLabel}`,
      status: 'upcoming',
      mapViews: 0,
      saves: 0,
      directions: 0,
      checkIns: 0,
    };
    updateHostedEvents([...hostedEvents, repeatedEvent]);
    updateHostProfile({
      hostedEventIds: [...hostProfile.hostedEventIds, repeatedEventId],
    });
    setSelectedTab('active');
  };

  if (!isDemoVerified) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.hostScreen}>
          <View style={styles.hostScreenHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Back to profile"
              style={styles.profileEditorBackButton}
              onPress={() => router.replace('/profile')}
            >
              <Ionicons name="arrow-back" size={22} color="#2C2A29" />
            </TouchableOpacity>
            <Text style={styles.profileEditorTitle}>Host dashboard</Text>
            <View style={styles.profileEditorHeaderSpacer} />
          </View>
          <View style={styles.hostEmptyState}>
            <Ionicons name="shield-checkmark-outline" size={40} color="#7A5CFF" />
            <Text style={styles.profileSectionTitle}>Host preview locked</Text>
            <Text style={styles.profileSectionCaption}>
              Complete the demo verification flow to preview host tools.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.profileHostButton}
              onPress={() => router.replace('/profile/verify-host')}
            >
              <Text style={styles.profileHostButtonText}>Verify host</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.hostScreen}>
        <View style={styles.hostScreenHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
            style={styles.profileEditorBackButton}
            onPress={() => router.replace('/profile')}
          >
            <Ionicons name="arrow-back" size={22} color="#2C2A29" />
          </TouchableOpacity>
          <Text style={styles.profileEditorTitle}>Host dashboard</Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.hostPostButton}
            onPress={startNewEvent}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.profileHostButtonText}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.hostDashboardContent}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: allTimeMetricsVisible }}
            style={styles.hostSummaryButton}
            onPress={() => setAllTimeMetricsVisible((visible) => !visible)}
          >
            <Ionicons name="stats-chart-outline" size={17} color="#4B2E83" />
            <Text style={styles.hostSummaryButtonText}>
              {allTimeMetricsVisible ? 'Hide all-time summary' : 'Show all-time summary'}
            </Text>
            <Ionicons
              name={allTimeMetricsVisible ? 'chevron-up' : 'chevron-down'}
              size={17}
              color="#4B2E83"
            />
          </TouchableOpacity>
          {allTimeMetricsVisible ? (
            <View style={styles.hostReachCard}>
              <View style={styles.hostReachHeader}>
                <View>
                  <Text style={styles.hostReachTitle}>All-time metrics</Text>
                  <Text style={styles.profileSectionCaption}>Across all events · demo data</Text>
                </View>
                <View style={styles.hostDemoBadge}>
                  <Text style={styles.hostDemoBadgeText}>DEMO</Text>
                </View>
              </View>
              <View style={styles.hostReachMetrics}>
                {([
                  ['Map views', totals.mapViews],
                  ['Saves', totals.saves],
                  ['Directions', totals.directions],
                ] as const).map(([label, total]) => (
                  <View key={label} style={styles.hostReachMetric}>
                    <Text style={styles.hostReachValue}>{total.toLocaleString()}</Text>
                    <Text style={styles.hostReachLabel}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.hostDashboardTabs}>
            {([
              ['active', 'Live & Upcoming'],
              ['past', 'Past Recaps'],
            ] as const).map(([tab, label]) => {
              const selected = selectedTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  style={[styles.hostDashboardTab, selected && styles.hostDashboardTabActive]}
                  onPress={() => setSelectedTab(tab)}
                >
                  <Text
                    style={[
                      styles.hostDashboardTabText,
                      selected && styles.hostDashboardTabTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {eventsForTab.length ? (
            eventsForTab.map((event) => (
              <View key={event.id} style={styles.hostEventCard}>
                <View style={styles.hostEventHeader}>
                  <View style={styles.hostEventMain}>
                    {event.imageUri ? (
                      <Image source={{ uri: event.imageUri }} style={styles.hostEventPoster} />
                    ) : (
                      <View style={styles.hostEventPoster}>
                        <Ionicons name="image-outline" size={22} color="#7A5CFF" />
                      </View>
                    )}
                    <View style={styles.hostEventTitleGroup}>
                      <Text style={styles.hostEventTitle}>{event.title}</Text>
                      <Text style={styles.hostEventMeta}>
                        {event.dateLabel}{event.time ? ` · ${event.time}` : ''}
                      </Text>
                      <Text style={styles.hostEventMeta}>{event.venue}</Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        style={styles.hostEventLocationButton}
                        onPress={() => searchSavedEventLocation(event.location)}
                      >
                        <Ionicons name="location-outline" size={13} color="#7A5CFF" />
                        <Text style={styles.hostEventLocationText} numberOfLines={1}>
                          {event.location}
                        </Text>
                        <Ionicons name="open-outline" size={12} color="#7A5CFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {event.status === 'live' ? (
                    <View style={styles.hostLiveBadge}>
                      <View style={styles.hostLiveDot} />
                      <Text style={styles.hostLiveText}>LIVE</Text>
                    </View>
                  ) : null}
                </View>
                {event.perk ? (
                  <View style={[styles.highlightChip, styles.hostEventPerk]}>
                    <Text style={styles.highlightChipText}>{event.perk}</Text>
                  </View>
                ) : null}
                <View style={styles.hostEventFacts}>
                  <View style={styles.highlightChip}>
                    <Text style={styles.highlightChipText}>
                      {event.priceAmount === 0 ? 'Free' : `$${event.priceAmount}`}
                    </Text>
                  </View>
                  <View style={styles.highlightChip}>
                    <Text style={styles.highlightChipText}>{event.age}</Text>
                  </View>
                </View>
                <View style={styles.hostEventMetrics}>
                  {([
                    ['Views', event.mapViews],
                    ['Saves', event.saves],
                    ['Directions', event.directions],
                    ...(event.checkInsEnabled ? [['Check-ins', event.checkIns] as const] : []),
                  ] as const).map(([label, value]) => (
                    <View key={label} style={styles.hostEventMetric}>
                      <Text style={styles.hostEventMetricValue}>{value}</Text>
                      <Text style={styles.hostEventMetricLabel}>{label}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.hostEventActions}>
                  {event.status !== 'past' ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.hostEventAction}
                      onPress={() => editEvent(event)}
                    >
                      <Ionicons name="create-outline" size={15} color="#4B2E83" />
                      <Text style={styles.hostEventActionText}>Edit details</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    accessibilityRole="button"
                    style={styles.hostEventAction}
                    onPress={() => repeatNextWeek(event)}
                  >
                    <Ionicons name="repeat-outline" size={15} color="#4B2E83" />
                    <Text style={styles.hostEventActionText}>Repeat next week</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.hostEmptyState}>
              <Ionicons name="calendar-outline" size={34} color="#7A5CFF" />
              <Text style={styles.profileSectionTitle}>
                {selectedTab === 'active' ? 'No hosted events yet' : 'No past events yet'}
              </Text>
              <Text style={styles.profileSectionCaption}>
                {selectedTab === 'active'
                  ? 'Post an event to start your local dashboard preview.'
                  : 'Completed events will appear here.'}
              </Text>
              {selectedTab === 'active' ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.profileHostButton}
                  onPress={startNewEvent}
                >
                  <Text style={styles.profileHostButtonText}>Post an event</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </ScrollView>

        <Modal
          visible={editorVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setEditorVisible(false)}
        >
          <View style={styles.hostModalBackdrop}>
            <View style={styles.hostModalCard}>
              <View style={styles.hostModalHeader}>
                <Text style={styles.profileEditorTitle}>
                  {editingEventId ? 'Edit event' : 'Post an event'}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Close event editor"
                  onPress={() => setEditorVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#2C2A29" />
                </TouchableOpacity>
              </View>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.hostFormContent}
              >
                <View style={styles.hostPosterEditor}>
                  {draft.imageUri ? (
                    <Image
                      source={{ uri: draft.imageUri }}
                      style={styles.hostPosterPreview}
                      accessibilityLabel="Event poster preview"
                    />
                  ) : (
                    <View style={styles.hostPosterPreview}>
                      <Ionicons name="image-outline" size={30} color="#7A5CFF" />
                      <Text style={styles.hostPosterPlaceholderText}>Event poster</Text>
                    </View>
                  )}
                  <View style={styles.hostPosterActions}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.profilePhotoButton}
                      onPress={chooseEventPoster}
                    >
                      <Ionicons name="image-outline" size={16} color="#4B2E83" />
                      <Text style={styles.profilePhotoButtonText}>
                        {draft.imageUri ? 'Change poster' : 'Upload poster'}
                      </Text>
                    </TouchableOpacity>
                    {draft.imageUri ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() =>
                          setDraft((current) => ({ ...current, imageUri: null }))
                        }
                      >
                        <Text style={styles.profileRemovePhoto}>Remove poster</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
                <Text style={styles.profileFieldLabel}>Event name</Text>
                <TextInput
                  accessibilityLabel="Event name"
                  style={styles.profileField}
                  value={draft.title}
                  onChangeText={(title) => setDraft((current) => ({ ...current, title }))}
                  placeholder="Ithaca Open Mic"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Main tag</Text>
                <TextInput
                  accessibilityLabel="Main tag"
                  style={styles.profileField}
                  value={draft.category}
                  onChangeText={(category) =>
                    setDraft((current) => ({
                      ...current,
                      category,
                      additionalCategories: current.additionalCategories.filter(
                        (tag) => tag.toLowerCase() !== category.trim().toLowerCase(),
                      ),
                    }))
                  }
                  placeholder="Music"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Additional tags (optional)</Text>
                <Text style={styles.profileInterestHint}>Select any that also describe the event.</Text>
                {categoriesError ? (
                  <Text style={styles.hostLocationSearchStatus}>
                    Additional tags could not be loaded: {categoriesError}
                  </Text>
                ) : (
                  <View style={styles.profileReminderOptions}>
                    {categories
                      .filter(
                        ({ label }) =>
                          label.toLowerCase() !== draft.category.trim().toLowerCase(),
                      )
                      .map(({ id, label }) => {
                        const selected = draft.additionalCategories.includes(label);
                        return (
                          <TouchableOpacity
                            key={id}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: selected }}
                            style={[
                              styles.profileReminderOption,
                              selected && styles.profileReminderOptionSelected,
                            ]}
                            onPress={() =>
                              setDraft((current) => ({
                                ...current,
                                additionalCategories: current.additionalCategories.includes(label)
                                  ? current.additionalCategories.filter((tag) => tag !== label)
                                  : [...current.additionalCategories, label],
                              }))
                            }
                          >
                            <Text
                              style={[
                                styles.profileReminderOptionText,
                                selected && styles.profileReminderOptionTextSelected,
                              ]}
                            >
                              {label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    {!categories.length ? (
                      <Text style={styles.profileInterestHint}>No additional tags available.</Text>
                    ) : null}
                  </View>
                )}
                <Text style={styles.profileFieldLabel}>Perk or special offer (optional)</Text>
                <TextInput
                  accessibilityLabel="Perk or special offer"
                  style={styles.profileField}
                  value={draft.perk}
                  onChangeText={(perk) => setDraft((current) => ({ ...current, perk }))}
                  placeholder="Free entry before 9 PM"
                  placeholderTextColor="#A0988E"
                  maxLength={100}
                />
                <Text style={styles.profileFieldLabel}>Price</Text>
                <View style={styles.profileReminderOptions}>
                  {(['free', 'paid'] as const).map((priceType) => {
                    const selected = draft.priceType === priceType;
                    return (
                      <TouchableOpacity
                        key={priceType}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        style={[
                          styles.profileReminderOption,
                          selected && styles.profileReminderOptionSelected,
                        ]}
                        onPress={() =>
                          setDraft((current) => ({
                            ...current,
                            priceType,
                            priceAmount:
                              priceType === 'paid' && current.priceAmount === '0'
                                ? ''
                                : current.priceAmount,
                          }))
                        }
                      >
                        <Text
                          style={[
                            styles.profileReminderOptionText,
                            selected && styles.profileReminderOptionTextSelected,
                          ]}
                        >
                          {priceType === 'free' ? 'Free' : 'Paid'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {draft.priceType === 'paid' ? (
                  <>
                    <Text style={styles.profileFieldLabel}>Price in whole dollars (USD)</Text>
                    <TextInput
                      accessibilityLabel="Price in whole US dollars"
                      style={styles.profileField}
                      value={draft.priceAmount}
                      onChangeText={(priceAmount) =>
                        setDraft((current) => ({ ...current, priceAmount }))
                      }
                      placeholder="10"
                      placeholderTextColor="#A0988E"
                      keyboardType="number-pad"
                    />
                  </>
                ) : null}
                <Text style={styles.profileFieldLabel}>Age restriction</Text>
                <View style={styles.profileReminderOptions}>
                  {EVENT_AGE_OPTIONS.map((age) => {
                    const selected = draft.age === age;
                    return (
                      <TouchableOpacity
                        key={age}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        style={[
                          styles.profileReminderOption,
                          selected && styles.profileReminderOptionSelected,
                        ]}
                        onPress={() => setDraft((current) => ({ ...current, age }))}
                      >
                        <Text
                          style={[
                            styles.profileReminderOptionText,
                            selected && styles.profileReminderOptionTextSelected,
                          ]}
                        >
                          {age}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Text style={styles.profileFieldLabel}>Date label</Text>
                <TextInput
                  accessibilityLabel="Date label"
                  style={styles.profileField}
                  value={draft.dateLabel}
                  onChangeText={(dateLabel) => setDraft((current) => ({ ...current, dateLabel }))}
                  placeholder="Friday, Dec 12"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Time</Text>
                <TextInput
                  accessibilityLabel="Time"
                  style={styles.profileField}
                  value={draft.time}
                  onChangeText={(time) => setDraft((current) => ({ ...current, time }))}
                  placeholder="7:00 PM"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Venue name</Text>
                <TextInput
                  accessibilityLabel="Venue name"
                  style={styles.profileField}
                  value={draft.venue}
                  onChangeText={(venue) => setDraft((current) => ({ ...current, venue }))}
                  placeholder="Venue or organization"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Location or address</Text>
                <TextInput
                  accessibilityLabel="Location or address"
                  style={styles.profileField}
                  value={draft.location}
                  onChangeText={(location) => {
                    setDraft((current) => ({ ...current, location }));
                    setLocationSearchConfirmed(false);
                    setLocationSearchMessage('');
                  }}
                  placeholder="Venue address or searchable place"
                  placeholderTextColor="#A0988E"
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  style={styles.hostLocationSearchButton}
                  onPress={() => searchLocationOnGoogleMaps(draft.location)}
                >
                  <Ionicons name="map-outline" size={16} color="#4B2E83" />
                  <Text style={styles.hostLocationSearchText}>Search location on Google Maps</Text>
                </TouchableOpacity>
                {locationSearchMessage ? (
                  <Text
                    style={[
                      styles.hostLocationSearchStatus,
                      locationSearchConfirmed && styles.hostLocationSearchStatusSuccess,
                    ]}
                  >
                    {locationSearchMessage}
                  </Text>
                ) : null}
                <Text style={styles.profileFieldLabel}>Description</Text>
                <TextInput
                  accessibilityLabel="Description"
                  style={[styles.profileField, styles.profileBioField]}
                  value={draft.description}
                  onChangeText={(description) =>
                    setDraft((current) => ({ ...current, description }))
                  }
                  placeholder="Share event details"
                  placeholderTextColor="#A0988E"
                  multiline
                  textAlignVertical="top"
                />
                <Text style={styles.profileFieldLabel}>Event status</Text>
                <View style={styles.profileReminderOptions}>
                  {EVENT_STATUSES.map((status) => {
                    const selected = draft.status === status.value;
                    return (
                      <TouchableOpacity
                        key={status.value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        style={[
                          styles.profileReminderOption,
                          selected && styles.profileReminderOptionSelected,
                        ]}
                        onPress={() =>
                          setDraft((current) => ({ ...current, status: status.value }))
                        }
                      >
                        <Text
                          style={[
                            styles.profileReminderOptionText,
                            selected && styles.profileReminderOptionTextSelected,
                          ]}
                        >
                          {status.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={styles.profileNotificationRow}>
                  <Text style={styles.profileNotificationTitle}>Enable check-ins</Text>
                  <Switch
                    accessibilityLabel="Enable event check-ins"
                    value={draft.checkInsEnabled}
                    onValueChange={(checkInsEnabled) =>
                      setDraft((current) => ({ ...current, checkInsEnabled }))
                    }
                    trackColor={{ false: '#D8D2CA', true: '#B9A8FF' }}
                    thumbColor={draft.checkInsEnabled ? '#7A5CFF' : '#FFFFFF'}
                  />
                </View>
                <Text style={styles.profileNotificationNote}>
                  This local preview does not publish an event or collect analytics.
                </Text>
              </ScrollView>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.profileSaveButton}
                onPress={saveEvent}
              >
                <Text style={styles.profileSaveButtonText}>
                  {editingEventId ? 'Save details' : 'Create demo event'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}
