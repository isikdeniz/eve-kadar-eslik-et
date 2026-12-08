import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { bathroomFlickers } from './bathroom-flicker-timing';

export function BathroomFlicker({ sound, begin }: { sound: boolean; begin: () => boolean }) {
  const player = useAudioPlayer(sound ? require('./bathroom-flicker.wav') : null);
  const loaded = useAudioPlayerStatus(player).isLoaded;
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if ((sound && !loaded) || !begin()) return;
    const animation = Animated.sequence(bathroomFlickers.flatMap(({ at, duration, darkness }, index) => {
      const previous = bathroomFlickers[index - 1];
      const gap = previous ? at - previous.at - previous.duration : at;
      return [
        Animated.delay(gap),
        Animated.timing(opacity, { toValue: darkness, duration: 12, useNativeDriver: true, isInteraction: false }),
        Animated.timing(opacity, { toValue: 0, duration: duration - 12, useNativeDriver: true, isInteraction: false }),
      ];
    }));
    if (sound) player.play();
    animation.start();
    return () => {
      animation.stop();
      opacity.setValue(0);
    };
  }, [begin, loaded, opacity, player, sound]);

  return <Animated.View testID="bathroom-flicker" pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity }]} />;
}
