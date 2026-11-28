import { useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';

import { styles } from '../../styles/app.styles';

type Props = {
  value: number;
  minimum: number;
  maximum: number;
  onChange: (value: number) => void;
};

export function RadiusSlider({ value, minimum, maximum, onChange }: Props) {
  const [trackWidth, setTrackWidth] = useState(0);
  const range = maximum - minimum;
  const updateValue = (x: number) => {
    if (!trackWidth) return;
    const nextValue = minimum + (Math.max(0, Math.min(x, trackWidth)) / trackWidth) * range;
    onChange(Math.round(nextValue));
  };
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => updateValue(event.nativeEvent.locationX),
      onPanResponderMove: (event) => updateValue(event.nativeEvent.locationX),
    }),
  ).current;
  const progress = range ? ((value - minimum) / range) * 100 : 0;

  return (
    <View>
      <View style={styles.radiusSliderHeader}>
        <Text style={styles.filterLabel}>Search radius</Text>
        <Text style={styles.radiusValue}>{value} mi</Text>
      </View>
      <View
        style={styles.radiusSliderTrack}
        onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        {...responder.panHandlers}
      >
        <View style={[styles.radiusSliderFill, { width: `${progress}%` }]} />
        <View style={[styles.radiusSliderThumb, { left: `${progress}%` }]} />
      </View>
    </View>
  );
}
