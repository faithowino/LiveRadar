import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, ScrollView, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { styles } from '../../styles/app.styles';
import {
  DEFAULT_DISTANCE_OPTIONS,
  MAX_BUDGET_OPTIONS,
  useProfile,
} from './use-profile';

const REMINDER_LEAD_TIMES = [
  '15 minutes before',
  '1 hour before',
  '1 day before',
] as const;

export default function ProfileScreen() {
  const {
    attendeeProfile,
    hostProfile,
    hostedEvents,
    updateAttendeeProfile,
    updateEventNotificationPreferences,
  } = useProfile();
  const eventNotificationPreferences = attendeeProfile.eventNotificationPreferences;
  const hostIsDemoVerified = hostProfile.isVerified && hostProfile.verificationMode === 'demo';
  const activeHostedEventCount = hostedEvents.filter(
    (event) => hostProfile.hostedEventIds.includes(event.id) && event.status !== 'past',
  ).length;

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.profileContent, styles.screenTopInsetSpacing]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            {attendeeProfile.avatarUri ? (
              <Image
                source={{ uri: attendeeProfile.avatarUri }}
                style={styles.avatar}
                accessibilityLabel={`${attendeeProfile.name}'s profile photo`}
              />
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={42} color="#7A5CFF" />
              </View>
            )}
            <View style={styles.profileNameRow}>
              <Text style={styles.profileName}>{attendeeProfile.name}</Text>
              {hostIsDemoVerified ? (
                <View
                  accessibilityLabel="Demo verified host"
                  style={styles.profileVerifiedBadge}
                >
                  <Ionicons name="checkmark-circle" size={16} color="#35805B" />
                  <Text style={styles.profileVerifiedText}>Demo verified</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.profileBio}>
              {attendeeProfile.bio || 'Add a short bio to your profile.'}
            </Text>
            <View style={styles.profileLocationRow}>
              <Ionicons name="location-outline" size={15} color="#7A5CFF" />
              <Text style={styles.profileLocation}>
                {attendeeProfile.locationContext
                  ? `${attendeeProfile.locationContext}, ${attendeeProfile.location}`
                  : attendeeProfile.location || 'Add your location'}
              </Text>
            </View>
            <Link href="/profile/edit" asChild>
              <TouchableOpacity accessibilityRole="button" style={styles.profileEditButton}>
                <Ionicons name="create-outline" size={17} color="#FFFFFF" />
                <Text style={styles.profileEditButtonText}>Edit profile</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </View>

        <View style={styles.profileHostCard}>
          <View style={styles.profileHostIntro}>
            <View style={styles.profileHostIcon}>
              <Ionicons name="storefront-outline" size={20} color="#4B2E83" />
            </View>
            <View style={styles.profileHostCopy}>
              <Text style={styles.profileSectionTitle}>Host dashboard</Text>
              <Text style={styles.profileSectionCaption}>
                {hostIsDemoVerified
                  ? `${hostProfile.organizationName || 'Host profile'} · ${activeHostedEventCount} active event${activeHostedEventCount === 1 ? '' : 's'}`
                  : 'Host events for your club, venue, or community.'}
              </Text>
            </View>
          </View>
          {hostIsDemoVerified ? (
            <Link href="/profile/hosted-events" asChild>
              <TouchableOpacity style={styles.profileHostButton} accessibilityRole="button">
                <Text style={styles.profileHostButtonText}>Open</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </Link>
          ) : (
            <Link href="/profile/verify-host" asChild>
              <TouchableOpacity style={styles.profileHostButton} accessibilityRole="button">
                <Text style={styles.profileHostButtonText}>Verify</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </Link>
          )}
        </View>

        <View style={styles.profileSection}>
          <View style={styles.profileSectionHeader}>
            <View>
              <Text style={styles.profileSectionTitle}>Your interests</Text>
              <Text style={styles.profileSectionCaption}>
                We use these to prioritize events you may enjoy.
              </Text>
            </View>
            <Link href="/profile/edit" asChild>
              <TouchableOpacity accessibilityRole="button" accessibilityLabel="Edit profile interests">
                <Text style={styles.profileSectionAction}>Edit</Text>
              </TouchableOpacity>
            </Link>
          </View>
          {attendeeProfile.interests.length ? (
            <View style={styles.profileInterestChips}>
              {attendeeProfile.interests.map((interest) => (
                <View key={interest} style={styles.profileInterestChip}>
                  <Text style={styles.profileInterestText}>{interest}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.profileEmptyText}>Add interests to personalize your event feed.</Text>
          )}
        </View>

        <View style={styles.profileSection}>
          <Text style={styles.profileSectionTitle}>Default Explore filters</Text>
          <Text style={styles.profileSectionCaption}>
            Events open with these budget and distance preferences.
          </Text>
          <Text style={styles.profilePreferenceLabel}>Maximum budget</Text>
          <View style={styles.profileInterestChips}>
            {MAX_BUDGET_OPTIONS.map((option) => {
              const selected = attendeeProfile.maxBudget === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.profileInterestChip,
                    selected && styles.profileInterestChipSelected,
                  ]}
                  onPress={() => updateAttendeeProfile({ maxBudget: option.value })}
                >
                  <Text
                    style={[
                      styles.profileInterestText,
                      selected && styles.profileInterestTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.profilePreferenceLabel}>Default distance</Text>
          <View style={styles.profileInterestChips}>
            {DEFAULT_DISTANCE_OPTIONS.map((option) => {
              const selected = attendeeProfile.defaultDistanceMiles === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  style={[
                    styles.profileInterestChip,
                    selected && styles.profileInterestChipSelected,
                  ]}
                  onPress={() =>
                    updateAttendeeProfile({ defaultDistanceMiles: option.value })
                  }
                >
                  <Text
                    style={[
                      styles.profileInterestText,
                      selected && styles.profileInterestTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.profileNotificationHeading}>
            <Ionicons name="calendar-outline" size={20} color="#7A5CFF" />
            <Text style={styles.profileSectionTitle}>Calendar sync</Text>
          </View>
          <View style={styles.profileNotificationRow}>
            <View style={styles.profileNotificationCopy}>
              <Text style={styles.profileNotificationTitle}>Auto-add saved events</Text>
              <Text style={styles.profileSectionCaption}>
                Choose whether saved events should be added to your calendar.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Auto-add saved events"
              value={attendeeProfile.autoAddSavedEvents}
              onValueChange={(autoAddSavedEvents) =>
                updateAttendeeProfile({ autoAddSavedEvents })
              }
              trackColor={{ false: '#D8D2CA', true: '#B9A8FF' }}
              thumbColor={attendeeProfile.autoAddSavedEvents ? '#7A5CFF' : '#FFFFFF'}
            />
          </View>
          <Text style={styles.profileNotificationNote}>
            Calendar access and event writes are not connected in this prototype.
          </Text>
        </View>

        <View style={styles.profileSection}>
          <View style={styles.profileNotificationHeading}>
            <Ionicons name="notifications-outline" size={20} color="#7A5CFF" />
            <Text style={styles.profileSectionTitle}>Event reminders &amp; alerts</Text>
          </View>
          <View style={styles.profileNotificationRow}>
            <View style={styles.profileNotificationCopy}>
              <Text style={styles.profileNotificationTitle}>Saved-event reminders</Text>
              <Text style={styles.profileSectionCaption}>
                Choose whether you want a reminder before a saved event.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Saved-event reminders"
              value={eventNotificationPreferences.savedEventRemindersEnabled}
              onValueChange={(savedEventRemindersEnabled) =>
                updateEventNotificationPreferences({ savedEventRemindersEnabled })
              }
              trackColor={{ false: '#D8D2CA', true: '#B9A8FF' }}
              thumbColor={eventNotificationPreferences.savedEventRemindersEnabled ? '#7A5CFF' : '#FFFFFF'}
            />
          </View>
          {eventNotificationPreferences.savedEventRemindersEnabled ? (
            <View style={styles.profileReminderTiming}>
              <Text style={styles.profileNotificationTitle}>Remind me</Text>
              <View style={styles.profileReminderOptions}>
                {REMINDER_LEAD_TIMES.map((leadTime) => {
                  const selected = eventNotificationPreferences.reminderLeadTime === leadTime;
                  return (
                    <TouchableOpacity
                      key={leadTime}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      style={[
                        styles.profileReminderOption,
                        selected && styles.profileReminderOptionSelected,
                      ]}
                      onPress={() =>
                        updateEventNotificationPreferences({ reminderLeadTime: leadTime })
                      }
                    >
                      <Text
                        style={[
                          styles.profileReminderOptionText,
                          selected && styles.profileReminderOptionTextSelected,
                        ]}
                      >
                        {leadTime}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ) : null}
          <View style={[styles.profileNotificationRow, styles.profileNotificationRowLast]}>
            <View style={styles.profileNotificationCopy}>
              <Text style={styles.profileNotificationTitle}>Event changes</Text>
              <Text style={styles.profileSectionCaption}>
                Choose whether you want updates about saved events.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Event changes"
              value={eventNotificationPreferences.eventChangeAlertsEnabled}
              onValueChange={(eventChangeAlertsEnabled) =>
                updateEventNotificationPreferences({ eventChangeAlertsEnabled })
              }
              trackColor={{ false: '#D8D2CA', true: '#B9A8FF' }}
              thumbColor={eventNotificationPreferences.eventChangeAlertsEnabled ? '#7A5CFF' : '#FFFFFF'}
            />
          </View>
          <View style={[styles.profileNotificationRow, styles.profileNotificationRowLast]}>
            <View style={styles.profileNotificationCopy}>
              <Text style={styles.profileNotificationTitle}>Live Radar nearby</Text>
              <Text style={styles.profileSectionCaption}>
                Choose whether you want nearby event alerts.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Live Radar nearby"
              value={eventNotificationPreferences.liveRadarNearbyAlertsEnabled}
              onValueChange={(liveRadarNearbyAlertsEnabled) =>
                updateEventNotificationPreferences({ liveRadarNearbyAlertsEnabled })
              }
              trackColor={{ false: '#D8D2CA', true: '#B9A8FF' }}
              thumbColor={
                eventNotificationPreferences.liveRadarNearbyAlertsEnabled ? '#7A5CFF' : '#FFFFFF'
              }
            />
          </View>
          <Text style={styles.profileNotificationNote}>
            Push notification delivery is not connected in this prototype.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
