import { Image, Text, TouchableOpacity, View } from 'react-native';

import type { Event } from '../../types/event';
import { styles } from '../../styles/app.styles';

type Props = {
  event: Event;
  onPress: (event: Event) => void;
};

export function EventCard({ event, onPress }: Props) {
  const venueName = event.venueName?.trim();

  return (
    <TouchableOpacity style={styles.eventCard} onPress={() => onPress(event)}>
      <Image source={event.imageSource} style={styles.cardThumbnail} />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle}>{event.name}</Text>
        {venueName ? <Text style={styles.cardSubText}>{venueName}</Text> : null}
      </View>
    </TouchableOpacity>
  );
}
