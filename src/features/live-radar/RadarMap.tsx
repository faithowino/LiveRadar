import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Circle, Marker, type Region } from 'react-native-maps';

import { styles } from '../../styles/app.styles';
import type { Event } from '../../types/event';
import { getCategoryIcon } from './CategoryChips';
import type { UserLocation } from './location';

type Props = {
  location: UserLocation;
  onMyLocation: () => Promise<UserLocation | null>;
  events: Event[];
  radiusMiles: number;
  fitRadiusRequest: number;
  focusedEvent: Event | null;
  onEventSelect: (event: Event) => void;
  onRegionChangeComplete: (region: Region) => void;
};

const MILES_PER_LATITUDE_DEGREE = 68;

const getRadiusRegion = (location: UserLocation, radiusMiles: number): Region => {
  const longitudeScale = Math.max(
    Math.cos((location.latitude * Math.PI) / 180),
    0.01,
  );
  const radiusDiameter = radiusMiles * 2;

  return {
    ...location,
    latitudeDelta: radiusDiameter / MILES_PER_LATITUDE_DEGREE,
    longitudeDelta: radiusDiameter / (MILES_PER_LATITUDE_DEGREE * longitudeScale),
  };
};

const FOCUSED_REGION_DELTAS = {
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

type MarkerProps = {
  event: Event;
  isSelected: boolean;
  onPress: () => void;
};

function EventMapMarker({ event, isSelected, onPress }: MarkerProps) {
  const isLive = event.status === 'live' || event.date === 'Tonight';
  const [pulse] = useState(() => new Animated.Value(0.75));

  useEffect(() => {
    if (!isLive) return;

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.28,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.75,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [isLive, pulse]);

  const price = event.priceAmount === 0 ? 'Free' : `$${event.priceAmount}`;
  const icon = getCategoryIcon(event.categories?.[0] ?? event.category);
  const ringOpacity = pulse.interpolate({
    inputRange: [0.75, 1.28],
    outputRange: [0.75, 0],
  });

  return (
    <Marker
      coordinate={event.coordinates}
      title={event.name}
      description={event.location}
      onPress={onPress}
      tracksViewChanges={isSelected}
      zIndex={isSelected ? 2 : 1}
    >
      <View style={[styles.mapMarkerPill, isSelected && styles.mapMarkerSelected]}>
        {isLive ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mapMarkerLiveRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: pulse }],
              },
            ]}
          />
        ) : null}
        <View style={[styles.mapMarkerIcon, isSelected && styles.mapMarkerIconSelected]}>
          <Ionicons name={icon} size={16} color={isSelected ? '#FFFFFF' : '#7A5CFF'} />
        </View>
        <Text style={styles.mapMarkerText}>{price}</Text>
      </View>
    </Marker>
  );
}

export function RadarMap({
  location,
  onMyLocation,
  events,
  radiusMiles,
  fitRadiusRequest,
  focusedEvent,
  onEventSelect,
  onRegionChangeComplete,
}: Props) {
  const mapRef = useRef<MapView>(null);
  const programmaticMove = useRef(false);
  const programmaticMoveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousLocation = useRef(location);
  const previousFitRequest = useRef(fitRadiusRequest);

  const animateToRegion = useCallback((nextRegion: Region, duration: number) => {
    if (!mapRef.current) return;

    programmaticMove.current = true;
    if (programmaticMoveTimeout.current) {
      clearTimeout(programmaticMoveTimeout.current);
    }
    mapRef.current.animateToRegion(nextRegion, duration);
    programmaticMoveTimeout.current = setTimeout(() => {
      programmaticMove.current = false;
      programmaticMoveTimeout.current = null;
    }, duration + 150);
  }, []);

  useEffect(() => {
    const hasLocationChanged = previousLocation.current !== location;
    previousLocation.current = location;

    if (hasLocationChanged) {
      animateToRegion(getRadiusRegion(location, radiusMiles), 450);
    }
  }, [animateToRegion, location, radiusMiles]);

  useEffect(() => {
    if (previousFitRequest.current === fitRadiusRequest) return;
    previousFitRequest.current = fitRadiusRequest;
    animateToRegion(getRadiusRegion(location, radiusMiles), 450);
  }, [animateToRegion, fitRadiusRequest, location, radiusMiles]);

  useEffect(() => {
    if (!focusedEvent) return;
    animateToRegion({ ...focusedEvent.coordinates, ...FOCUSED_REGION_DELTAS }, 450);
  }, [animateToRegion, focusedEvent]);

  useEffect(
    () => () => {
      if (programmaticMoveTimeout.current) {
        clearTimeout(programmaticMoveTimeout.current);
      }
    },
    [],
  );

  const recenter = async () => {
    await onMyLocation();
  };

  return (
    <View style={styles.mapContainer}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={getRadiusRegion(location, radiusMiles)}
        mapType="standard"
        showsCompass
        showsUserLocation
        showsMyLocationButton={false}
        onRegionChangeComplete={(nextRegion, details) => {
          const isGesture = details?.isGesture ?? !programmaticMove.current;
          if (isGesture) onRegionChangeComplete(nextRegion);

          if (details?.isGesture === false && programmaticMoveTimeout.current) {
            clearTimeout(programmaticMoveTimeout.current);
            programmaticMoveTimeout.current = null;
            programmaticMove.current = false;
          }
        }}
      >
        <Circle
          center={location}
          radius={radiusMiles * 1609.34}
          fillColor="rgba(122, 92, 255, 0.08)"
          strokeColor="rgba(122, 92, 255, 0.35)"
          strokeWidth={1.5}
        />
        {events.map((event) => (
          <EventMapMarker
            key={event.id}
            event={event}
            isSelected={focusedEvent?.id === event.id}
            onPress={() => onEventSelect(event)}
          />
        ))}
      </MapView>
      <TouchableOpacity
        accessibilityRole="button"
        style={styles.myLocationButton}
        onPress={recenter}
      >
        <Text style={styles.myLocationButtonText}>My Location</Text>
      </TouchableOpacity>
    </View>
  );
}
