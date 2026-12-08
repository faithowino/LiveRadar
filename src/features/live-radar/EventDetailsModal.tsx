import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { recordEventMetric } from '../../lib/api';
import { styles } from '../../styles/app.styles';
import { formatEventPrice, type Event } from '../../types/event';
import { useSavedEvents } from './use-saved-events';

type Props = {
  event: Event | null;
  onClose: () => void;
};

function getAboutParagraphs(text: string) {
  const sourceParagraphs = text
    .split(/\r?\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return sourceParagraphs.flatMap((paragraph) => {
    const sentences = paragraph.split(/(?<=[.!?])\s+(?=[A-Z0-9])/);
    const groupedParagraphs: string[] = [];
    for (let index = 0; index < sentences.length; index += 2) {
      groupedParagraphs.push(sentences.slice(index, index + 2).join(' '));
    }
    return groupedParagraphs;
  });
}

export function EventDetailsModal({ event, onClose }: Props) {
  const { savedEventIds, toggleSaved } = useSavedEvents();
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [directionsError, setDirectionsError] = useState<string | null>(null);
  const isSaved = event ? savedEventIds.includes(event.id) : false;
  const { canSave } = useSavedEvents();
  const hasMoreAboutText = event ? event.about.length > 150 : false;
  const aboutParagraphs = event ? getAboutParagraphs(event.about) : [];

  const openDirections = async () => {
    if (!event) return;

    const destination = encodeURIComponent(event.location);
    const url =
      Platform.OS === 'ios'
        ? `maps://?daddr=${destination}&dirflg=d`
        : `https://www.google.com/maps/dir/?api=1&destination=${destination}`;

    try {
      const canOpen = await Linking.canOpenURL(url);
      if (!canOpen) {
        setDirectionsError('Directions are unavailable on this device.');
        return;
      }

      await Linking.openURL(url);
    } catch {
      setDirectionsError('Could not open directions for this event.');
      return;
    }

    try {
      await recordEventMetric(event.id, 'directions_click');
      setDirectionsError(null);
    } catch {
      setDirectionsError('Directions opened, but the click could not be recorded.');
    }
  };

  const handleSave = async () => {
    if (!event) return;
    if (!canSave) {
      Alert.alert('Sign in required', 'Saved events will be available after sign-in is connected.');
      return;
    }

    try {
      await toggleSaved(event.id);
    } catch (saveError) {
      Alert.alert(
        'Could not update saved events',
        saveError instanceof Error ? saveError.message : 'Please try again.',
      );
    }
  };

  return (
    <Modal visible={event !== null} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.fullEventContainer}>
        <View style={styles.detailsHeader}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to events"
            style={styles.backButton}
            onPress={onClose}
          >
            <Ionicons name="arrow-back" size={18} color="#2C2A29" />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          {event && (
            <TouchableOpacity
              style={styles.saveButton}
              onPress={() => void handleSave()}
              accessibilityLabel={
                canSave
                  ? isSaved
                    ? 'Remove event from saved events'
                    : 'Save event'
                  : 'Sign in to save event'
              }
            >
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={28}
                color="#E94F8A"
              />
            </TouchableOpacity>
          )}
        </View>
        {event && (
          <ScrollView
            style={styles.eventDetailsScroll}
            showsVerticalScrollIndicator={false}
          >
            <Image source={event.imageSource} style={styles.posterImage} />
            <Text style={styles.detailsEventName}>{event.name}</Text>
            <View style={styles.detailsBox}>
              <View style={styles.eventDetailRow}>
                <Text style={styles.eventDetailLabel}>Date</Text>
                <Text style={styles.eventDetailValue}>{event.date}</Text>
              </View>
              <View style={styles.eventDetailRow}>
                <Text style={styles.eventDetailLabel}>Time</Text>
                <Text style={styles.eventDetailValue}>{event.time}</Text>
              </View>
              <View style={styles.eventDetailRow}>
                <Text style={styles.eventDetailLabel}>Venue</Text>
                <Text style={styles.eventDetailValue}>{event.venueName || 'Not provided'}</Text>
              </View>
              <View style={styles.eventDetailRow}>
                <Text style={styles.eventDetailLabel}>Address</Text>
                <Text style={styles.eventDetailValue}>{event.venueAddress || 'Not provided'}</Text>
              </View>
              <View style={styles.eventDetailRow}>
                <Text style={styles.eventDetailLabel}>Price</Text>
                <Text style={styles.eventDetailValue}>{formatEventPrice(event)}</Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.infoSection}
              onPress={() => hasMoreAboutText && setAboutExpanded(true)}
              accessibilityLabel="About this event"
            >
              <Text style={styles.detailsSectionTitle}>About this event</Text>
              <Text style={styles.bodyText} numberOfLines={hasMoreAboutText ? 3 : undefined}>
                {aboutParagraphs.map((paragraph, index) => (
                  <Text key={`${index}-${paragraph}`}>
                    {index > 0 ? '\n\n' : ''}
                    {paragraph}
                  </Text>
                ))}
              </Text>
              {hasMoreAboutText && <Text style={styles.readMoreText}>Read more</Text>}
            </TouchableOpacity>
            <View style={styles.eventActions}>
              <View style={[styles.highlightChip, styles.eventActionChip]}>
                <Text style={styles.highlightChipText}>{event.perk}</Text>
              </View>
              <View style={styles.eventActionRow}>
                <TouchableOpacity style={styles.directionsChip} onPress={openDirections}>
                  <Ionicons name="navigate-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.directionsChipText}>Get directions</Text>
                </TouchableOpacity>
              </View>
            </View>
            {directionsError ? <Text style={styles.locationError}>{directionsError}</Text> : null}
          </ScrollView>
        )}
      </SafeAreaView>
      <Modal
        visible={aboutExpanded && event !== null}
        animationType="fade"
        transparent
        onRequestClose={() => setAboutExpanded(false)}
      >
        <View style={styles.aboutModalBackdrop}>
          <View style={styles.aboutModalCard}>
            <View style={styles.aboutModalHeader}>
              <Text style={styles.detailsSectionTitle}>About this event</Text>
              <TouchableOpacity
                onPress={() => setAboutExpanded(false)}
                accessibilityLabel="Close about this event"
                style={styles.aboutCloseButton}
              >
                <Ionicons name="close" size={24} color="#2C2A29" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.bodyText}>{aboutParagraphs.join('\n\n')}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}
