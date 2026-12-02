import { Ionicons } from '@expo/vector-icons';
import type { ComponentRef } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SAMPLE_EVENTS } from '../../data/sample-events';
import { styles } from '../../styles/app.styles';
import type { Event } from '../../types/event';
import { CategoryChips } from './CategoryChips';
import { EventDetailsModal } from './EventDetailsModal';
import {
  findLocation,
  getCurrentLocation,
  getLocationPermissionStatus,
  requestLocationPermission,
  type UserLocation,
} from './location';
import { RadarMap } from './RadarMap';
import { RadiusSlider } from './RadiusSlider';
import {
  eventMatchesBudget,
  MAX_BUDGET_OPTIONS,
  prioritizeEventsByInterest,
  useProfile,
} from './use-profile';
import { useSavedEvents } from './use-saved-events';

const TIME_FILTERS = ['All', 'Live Now', 'Tonight', 'This Week'] as const;
type TimeFilter = (typeof TIME_FILTERS)[number];
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const isLiveEvent = (event: Event) => event.status === 'live' || event.date === 'Tonight';

const isThisWeekEvent = (event: Event) => {
  if (event.status === 'past') return false;
  const date = event.date.toLowerCase();
  return ['today', 'tonight', 'tomorrow', 'this week', ...WEEKDAYS].some((day) =>
    date.includes(day),
  );
};

const matchesTimeFilter = (event: Event, filter: TimeFilter) => {
  switch (filter) {
    case 'Live Now':
      return isLiveEvent(event);
    case 'Tonight':
      return event.date === 'Tonight';
    case 'This Week':
      return isThisWeekEvent(event);
    case 'All':
      return true;
  }
};

const DEFAULT_LOCATION: UserLocation = {
  latitude: 42.444,
  longitude: -76.5019,
};

const distanceInMiles = (latitude: number, longitude: number, location: UserLocation) => {
  const latitudeDistance = (latitude - location.latitude) * 69;
  const longitudeDistance =
    (longitude - location.longitude) * 69 * Math.cos((location.latitude * Math.PI) / 180);
  return Math.sqrt(latitudeDistance ** 2 + longitudeDistance ** 2);
};

export default function RadarScreen() {
  const { attendeeProfile, updateAttendeeProfile } = useProfile();
  const { savedEventIds, toggleSaved } = useSavedEvents();
  const carouselRef = useRef<FlatList<Event>>(null);
  const { width: screenWidth } = useWindowDimensions();
  const carouselCardWidth = Math.min(screenWidth - 32, 440);
  const carouselSidePadding = Math.max(16, (screenWidth - carouselCardWidth) / 2);
  const carouselSnapInterval = carouselCardWidth + 12;
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [permissionExplanationVisible, setPermissionExplanationVisible] = useState(false);
  const [locationLoading, setLocationLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [ageFilter, setAgeFilter] = useState<'Any age' | 'All ages' | '18+' | '21+'>('Any age');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('All');
  const [sessionRadiusMiles, setSessionRadiusMiles] = useState(
    attendeeProfile.defaultDistanceMiles,
  );
  const [radiusFitRequest, setRadiusFitRequest] = useState(0);
  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const searchInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    const loadLocation = async () => {
      const permission = await getLocationPermissionStatus();

      if (permission.granted) {
        setLocation(await getCurrentLocation());
      } else {
        setPermissionExplanationVisible(true);
      }

      setLocationLoading(false);
    };

    loadLocation().catch(() => {
      setLocationError('We could not retrieve your location. You can enter a city manually.');
      setLocationLoading(false);
      setPermissionExplanationVisible(true);
    });
  }, []);

  const useCurrentLocation = async (): Promise<UserLocation | null> => {
    setLocationLoading(true);
    setLocationError(null);
    try {
      const permission = await requestLocationPermission();

      if (!permission.granted) {
        setLocationError('Location access was not granted. Enter a city to explore nearby events.');
        setPermissionExplanationVisible(false);
        searchInputRef.current?.focus();
        return null;
      }

      const nextLocation = await getCurrentLocation();
      setLocation(nextLocation);
      setActiveEventId(null);
      setPermissionExplanationVisible(false);
      return nextLocation;
    } catch {
      setLocationError('We could not retrieve your location. You can enter a city manually.');
      setPermissionExplanationVisible(false);
      searchInputRef.current?.focus();
      return null;
    } finally {
      setLocationLoading(false);
    }
  };

  const useManualLocation = async () => {
    const query = searchQuery.trim();
    if (!query) {
      setLocationError('Enter a city or address to search.');
      return;
    }

    setLocationLoading(true);
    setLocationError(null);
    try {
      const nextLocation = await findLocation(query);

      if (!nextLocation) {
        setLocationError('We could not find that place. Try a nearby city or address.');
        return;
      }

      setLocation(nextLocation);
      setSearchQuery('');
      setActiveEventId(null);
      carouselRef.current?.scrollToOffset({ offset: 0, animated: false });
    } catch {
      setLocationError('Manual location search is unavailable right now. Try again later.');
    } finally {
      setLocationLoading(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return prioritizeEventsByInterest(
      SAMPLE_EVENTS.filter(
        (event) =>
          (category === 'All' ||
            event.categories?.includes(category) ||
            event.category === category) &&
          eventMatchesBudget(event.priceAmount, attendeeProfile.maxBudget) &&
          (ageFilter === 'Any age' || event.age === ageFilter) &&
          matchesTimeFilter(event, timeFilter) &&
          (!normalizedQuery ||
            `${event.name} ${event.location} ${event.categories?.join(' ') ?? ''} ${event.category}`
              .toLowerCase()
              .includes(normalizedQuery)) &&
          distanceInMiles(
            event.coordinates.latitude,
            event.coordinates.longitude,
            location,
          ) <= sessionRadiusMiles,
      ),
      attendeeProfile.interests,
    );
  }, [
    ageFilter,
    attendeeProfile.interests,
    attendeeProfile.maxBudget,
    category,
    location,
    searchQuery,
    sessionRadiusMiles,
    timeFilter,
  ]);

  const activeEvent = filteredEvents.find((event) => event.id === activeEventId) ?? null;
  const activeFilterCount = [
    category !== 'All',
    timeFilter !== 'All',
    ageFilter !== 'Any age',
    sessionRadiusMiles !== attendeeProfile.defaultDistanceMiles,
    attendeeProfile.maxBudget !== 'any',
    searchQuery.trim().length > 0,
  ].filter(Boolean).length;

  const handleRegionChangeComplete = (region: { latitudeDelta: number }) => {
    const mapRadius = Math.round(region.latitudeDelta * 34);
    setSessionRadiusMiles(Math.min(25, Math.max(0.5, mapRadius)));
  };

  const resetCarouselSelection = () => {
    setActiveEventId(null);
    carouselRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    resetCarouselSelection();
  };

  const handleTimeFilterChange = (nextFilter: TimeFilter) => {
    setTimeFilter(nextFilter);
    resetCarouselSelection();
  };

  const handleMapEventSelect = (event: Event) => {
    setActiveEventId(event.id);
    const index = filteredEvents.findIndex((item) => item.id === event.id);
    if (index >= 0) {
      carouselRef.current?.scrollToOffset({
        offset: index * carouselSnapInterval,
        animated: true,
      });
    }
  };

  const handleCarouselMomentumEnd = (offset: number) => {
    const index = Math.max(
      0,
      Math.min(filteredEvents.length - 1, Math.round(offset / carouselSnapInterval)),
    );
    const event = filteredEvents[index];
    if (event) setActiveEventId(event.id);
  };

  const resetFilters = () => {
    setCategory('All');
    setTimeFilter('All');
    setAgeFilter('Any age');
    setSessionRadiusMiles(attendeeProfile.defaultDistanceMiles);
    setRadiusFitRequest((request) => request + 1);
    setSearchQuery('');
    setActiveEventId(null);
    carouselRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <View style={styles.mapPlaceholder}>
        <RadarMap
          location={location}
          onMyLocation={useCurrentLocation}
          events={filteredEvents}
          radiusMiles={sessionRadiusMiles}
          focusedEvent={activeEvent}
          onEventSelect={handleMapEventSelect}
          onRegionChangeComplete={handleRegionChangeComplete}
          fitRadiusRequest={radiusFitRequest}
        />
        <View style={styles.radarOverlay}>
          <View style={styles.radarHeaderRow}>
            <TouchableOpacity
              accessibilityLabel="Open event filters"
              style={styles.filterButton}
              onPress={() => setFiltersVisible(true)}
            >
              <Ionicons name="options-outline" size={24} color="#E94F8A" />
              {activeFilterCount ? (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
          <TextInput
            ref={searchInputRef}
            style={styles.searchBar}
            value={searchQuery}
            onChangeText={(query) => {
              setSearchQuery(query);
              resetCarouselSelection();
            }}
            onSubmitEditing={useManualLocation}
            returnKeyType="search"
            placeholder="Search events, or enter a place and press search..."
            placeholderTextColor="#A0988E"
          />
          {locationError ? (
            <View style={styles.radarLocationErrorBanner}>
              <Ionicons
                name="alert-circle-outline"
                size={17}
                color="#A33B3B"
                style={styles.radarLocationErrorIcon}
              />
              <Text style={styles.radarLocationErrorText}>{locationError}</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Dismiss location error"
                style={styles.radarLocationErrorDismiss}
                onPress={() => setLocationError(null)}
              >
                <Ionicons name="close" size={16} color="#8E3333" />
              </TouchableOpacity>
            </View>
          ) : null}
          <CategoryChips selected={category} onChange={handleCategoryChange} />
          <View style={styles.timeFilterRow}>
            {TIME_FILTERS.map((filter) => {
              const isSelected = timeFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  style={[styles.timeFilterChip, isSelected && styles.timeFilterChipActive]}
                  onPress={() => handleTimeFilterChange(filter)}
                >
                  <Text
                    style={[
                      styles.timeFilterText,
                      isSelected && styles.timeFilterTextActive,
                    ]}
                  >
                    {filter}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
        {filteredEvents.length ? (
          <FlatList
            ref={carouselRef}
            horizontal
            data={filteredEvents}
            style={styles.radarCarousel}
            contentContainerStyle={[
              styles.radarCarouselContent,
              { paddingHorizontal: carouselSidePadding },
            ]}
            keyExtractor={(event) => event.id}
            showsHorizontalScrollIndicator={false}
            snapToInterval={carouselSnapInterval}
            decelerationRate="fast"
            disableIntervalMomentum
            getItemLayout={(_, index) => ({
              length: carouselCardWidth,
              offset: carouselSidePadding + carouselSnapInterval * index,
              index,
            })}
            onMomentumScrollEnd={(event) =>
              handleCarouselMomentumEnd(event.nativeEvent.contentOffset.x)
            }
            initialNumToRender={3}
            windowSize={3}
            renderItem={({ item }) => {
              const isLive = isLiveEvent(item);
              const distance = distanceInMiles(
                item.coordinates.latitude,
                item.coordinates.longitude,
                location,
              );
              const isSaved = savedEventIds.includes(item.id);

              return (
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => setSelectedEvent(item)}
                >
                  <View
                    style={[
                      styles.radarEventCard,
                      activeEventId === item.id && styles.radarEventCardSelected,
                      { width: carouselCardWidth },
                    ]}
                  >
                    <Image source={item.imageSource} style={styles.cardThumbnail} />
                    <View style={styles.radarCardContent}>
                      <View style={styles.radarCardTopRow}>
                        <Text
                          style={[styles.cardCategory, styles.radarCardCategory]}
                          numberOfLines={1}
                        >
                          {item.categories?.join(' · ') || item.category}
                        </Text>
                        {isLive ? (
                          <View style={styles.radarLiveBadge}>
                            <View style={styles.radarLiveDot} />
                            <Text style={styles.radarLiveBadgeText}>LIVE NOW</Text>
                          </View>
                        ) : null}
                        <Text style={styles.radarEventPrice}>
                          {item.priceAmount === 0 ? 'Free' : `$${item.priceAmount}`}
                        </Text>
                      </View>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <View style={styles.radarCardBottomRow}>
                        <Text
                          style={[styles.cardSubText, styles.radarEventLocation]}
                          numberOfLines={1}
                        >
                          {item.location}
                        </Text>
                        <Text style={styles.radarEventDistance}>
                          {distance.toFixed(1)} mi away
                        </Text>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={isSaved ? 'Unsave event' : 'Save event'}
                          style={styles.radarSaveButton}
                          onPress={(pressEvent) => {
                            pressEvent.stopPropagation();
                            toggleSaved(item.id);
                          }}
                        >
                          <Ionicons
                            name={isSaved ? 'heart' : 'heart-outline'}
                            size={18}
                            color="#E94F8A"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        ) : (
          <View style={[styles.radarCarousel, styles.radarEmptyCard]}>
            <Text style={styles.radarEmptyText}>No events match these filters.</Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.radarResetButton}
              onPress={resetFilters}
            >
              <Text style={styles.radarResetButtonText}>Reset filters</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
      <EventDetailsModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      <Modal
        visible={filtersVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFiltersVisible(false)}
      >
        <View style={styles.filterBackdrop}>
          <View style={styles.filterCard}>
            <View style={styles.filterTitleRow}>
              <Text style={styles.permissionTitle}>Filter events</Text>
              <TouchableOpacity onPress={() => setFiltersVisible(false)} accessibilityLabel="Close filters">
                <Ionicons name="close" size={24} color="#2C2A29" />
              </TouchableOpacity>
            </View>
            <Text style={styles.filterLabel}>Distance</Text>
            <RadiusSlider
              value={sessionRadiusMiles}
              minimum={0.5}
              maximum={25}
              onChange={setSessionRadiusMiles}
              onChangeComplete={(radius) => {
                setSessionRadiusMiles(radius);
                setRadiusFitRequest((request) => request + 1);
                resetCarouselSelection();
              }}
            />
            <Text style={styles.filterLabel}>Maximum budget</Text>
            <View style={styles.filterOptions}>
              {MAX_BUDGET_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterOption,
                    attendeeProfile.maxBudget === option.value && styles.filterOptionActive,
                  ]}
                  onPress={() => {
                    updateAttendeeProfile({ maxBudget: option.value });
                    resetCarouselSelection();
                  }}
                >
                  <Text
                    style={[
                      styles.filterOptionText,
                      attendeeProfile.maxBudget === option.value && styles.filterOptionTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.filterLabel}>Age</Text>
            <View style={styles.filterOptions}>
              {(['Any age', 'All ages', '18+', '21+'] as const).map((age) => (
                <TouchableOpacity
                  key={age}
                  style={[styles.filterOption, ageFilter === age && styles.filterOptionActive]}
                  onPress={() => {
                    setAgeFilter(age);
                    resetCarouselSelection();
                  }}
                >
                  <Text style={[styles.filterOptionText, ageFilter === age && styles.filterOptionTextActive]}>
                    {age}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.permissionPrimaryButton} onPress={() => setFiltersVisible(false)}>
              <Text style={styles.permissionPrimaryButtonText}>Apply filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={permissionExplanationVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPermissionExplanationVisible(false)}
      >
        <View style={styles.permissionBackdrop}>
          <View style={styles.permissionCard}>
            <Text style={styles.permissionTitle}>Find what's happening near you</Text>
            <Text style={styles.permissionText}>
              Allow LiveRadar to use your location so we can show nearby events, experiences, and activities.
            </Text>
            {locationLoading ? (
              <ActivityIndicator color="#7A5CFF" />
            ) : (
              <>
                <TouchableOpacity style={styles.permissionPrimaryButton} onPress={useCurrentLocation}>
                  <Text style={styles.permissionPrimaryButtonText}>Allow location access</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.permissionSecondaryButton}
                  onPress={() => {
                    setPermissionExplanationVisible(false);
                    searchInputRef.current?.focus();
                  }}
                >
                  <Text style={styles.permissionSecondaryButtonText}>Enter location manually</Text>
                </TouchableOpacity>
              </>
            )}
            {locationError && <Text style={styles.locationError}>{locationError}</Text>}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
