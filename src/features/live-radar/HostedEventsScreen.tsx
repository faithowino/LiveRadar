import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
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
  type HostEvent,
  type HostEventStatus,
} from './use-profile';

type EventDraft = Pick<
  HostEvent,
  'title' | 'category' | 'dateLabel' | 'time' | 'venue' | 'description' | 'status' | 'checkInsEnabled'
>;

const EMPTY_DRAFT: EventDraft = {
  title: '',
  category: 'Community',
  dateLabel: '',
  time: '',
  venue: '',
  description: '',
  status: 'upcoming',
  checkInsEnabled: false,
};

const EVENT_STATUSES: { value: HostEventStatus; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'live', label: 'Live' },
  { value: 'past', label: 'Past' },
];

export default function HostedEventsScreen() {
  const { hostProfile, hostedEvents, updateHostProfile, updateHostedEvents } = useProfile();
  const [selectedTab, setSelectedTab] = useState<'active' | 'past'>('active');
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EventDraft>({ ...EMPTY_DRAFT });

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
    setEditorVisible(true);
  };

  const editEvent = (event: HostEvent) => {
    setEditingEventId(event.id);
    setDraft({
      title: event.title,
      category: event.category,
      dateLabel: event.dateLabel,
      time: event.time,
      venue: event.venue,
      description: event.description,
      status: event.status,
      checkInsEnabled: event.checkInsEnabled,
    });
    setEditorVisible(true);
  };

  const saveEvent = () => {
    if (!draft.title.trim() || !draft.dateLabel.trim() || !draft.venue.trim()) {
      Alert.alert('Missing event details', 'Add an event name, date, and venue before saving.');
      return;
    }

    if (editingEventId) {
      updateHostedEvents(
        hostedEvents.map((event) =>
          event.id === editingEventId
            ? {
                ...event,
                ...draft,
                title: draft.title.trim(),
                category: draft.category.trim() || 'Community',
                dateLabel: draft.dateLabel.trim(),
                time: draft.time.trim(),
                venue: draft.venue.trim(),
                description: draft.description.trim(),
              }
            : event,
        ),
      );
    } else {
      const eventId = `host-event-${Date.now()}`;
      const event: HostEvent = {
        id: eventId,
        ...draft,
        title: draft.title.trim(),
        category: draft.category.trim() || 'Community',
        dateLabel: draft.dateLabel.trim(),
        time: draft.time.trim(),
        venue: draft.venue.trim(),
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
          <View style={styles.hostReachCard}>
            <View style={styles.hostReachHeader}>
              <View>
                <Text style={styles.hostReachTitle}>Total Ithaca reach</Text>
                <Text style={styles.profileSectionCaption}>Demo metrics · not live analytics</Text>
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
                  <View style={styles.hostEventTitleGroup}>
                    <Text style={styles.hostEventTitle}>{event.title}</Text>
                    <Text style={styles.hostEventMeta}>
                      {event.dateLabel}{event.time ? ` · ${event.time}` : ''}
                    </Text>
                    <Text style={styles.hostEventMeta}>{event.venue}</Text>
                  </View>
                  {event.status === 'live' ? (
                    <View style={styles.hostLiveBadge}>
                      <View style={styles.hostLiveDot} />
                      <Text style={styles.hostLiveText}>LIVE</Text>
                    </View>
                  ) : null}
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
                <Text style={styles.profileFieldLabel}>Event name</Text>
                <TextInput
                  accessibilityLabel="Event name"
                  style={styles.profileField}
                  value={draft.title}
                  onChangeText={(title) => setDraft((current) => ({ ...current, title }))}
                  placeholder="Ithaca Open Mic"
                  placeholderTextColor="#A0988E"
                />
                <Text style={styles.profileFieldLabel}>Category</Text>
                <TextInput
                  accessibilityLabel="Category"
                  style={styles.profileField}
                  value={draft.category}
                  onChangeText={(category) => setDraft((current) => ({ ...current, category }))}
                  placeholder="Music"
                  placeholderTextColor="#A0988E"
                />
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
                <Text style={styles.profileFieldLabel}>Venue</Text>
                <TextInput
                  accessibilityLabel="Venue"
                  style={styles.profileField}
                  value={draft.venue}
                  onChangeText={(venue) => setDraft((current) => ({ ...current, venue }))}
                  placeholder="Venue or neighborhood"
                  placeholderTextColor="#A0988E"
                />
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
