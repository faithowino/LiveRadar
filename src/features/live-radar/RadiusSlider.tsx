import { useRef } from 'react';
import { PanResponder, Text, View } from 'react-native';

import { styles } from '../../styles/app.styles';

type Props = {
  value: number;
  minimum: number;
  maximum: number;
  onChange: (value: number) => void;
  onChangeComplete?: (value: number) => void;
};

export function RadiusSlider({
  value,
  minimum,
  maximum,
  onChange,
  onChangeComplete,
}: Props) {
  const trackWidth = useRef(0);
  const currentValue = useRef(value);
  const sliderCallbacks = useRef({ minimum, maximum, onChange, onChangeComplete });
  sliderCallbacks.current = { minimum, maximum, onChange, onChangeComplete };
  currentValue.current = value;

  const range = maximum - minimum;
  const updateValue = (x: number) => {
    const width = trackWidth.current;
    const { minimum: min, maximum: max, onChange: change } = sliderCallbacks.current;
    if (!width || max <= min) return;

    const progress = Math.max(0, Math.min(x, width)) / width;
    const rawValue = min + progress * (max - min);
    const nextValue = Math.min(max, min + Math.round((rawValue - min) / 0.5) * 0.5);
    currentValue.current = nextValue;
    change(nextValue);
  };
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => updateValue(event.nativeEvent.locationX),
      onPanResponderMove: (event) => updateValue(event.nativeEvent.locationX),
      onPanResponderRelease: () =>
        sliderCallbacks.current.onChangeComplete?.(currentValue.current),
    }),
  ).current;
  const progress = range
    ? (Math.max(0, Math.min(1, (value - minimum) / range)) * 100)
    : 0;
  const displayValue = Number.isInteger(value) ? value : value.toFixed(1);

  return (
    <View>
      <View style={styles.radiusSliderHeader}>
        <Text style={styles.filterLabel}>Search radius</Text>
        <Text style={styles.radiusValue}>{displayValue} mi</Text>
      </View>
      <View
        style={styles.radiusSliderTrack}
        onLayout={(event) => {
          trackWidth.current = event.nativeEvent.layout.width;
        }}
        {...responder.panHandlers}
      >
        <View
          pointerEvents="none"
          style={[styles.radiusSliderFill, { width: `${progress}%` }]}
        />
        <View
          pointerEvents="none"
          style={[styles.radiusSliderThumb, { left: `${progress}%` }]}
        />
      </View>
    </View>
  );
}
