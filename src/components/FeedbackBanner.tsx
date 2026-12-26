import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FloatingFeedback } from '../game/types';

interface FeedbackBannerProps {
  feedbacks: FloatingFeedback[];
  onExpire: (id: string) => void;
}

const COLORS: Record<FloatingFeedback['kind'], string> = {
  coin: '#D97706',
  gem: '#DB2777',
  xp: '#16A34A',
  merge: '#0284C7',
  info: '#475569',
  energy: '#EA580C',
};

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({ feedbacks, onExpire }) => {
  const latest = feedbacks[feedbacks.length - 1];

  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(() => onExpire(latest.id), 1900);
    return () => clearTimeout(timer);
  }, [latest, onExpire]);

  if (!latest) return null;

  return (
    <View style={styles.wrap} pointerEvents="none">
      <View style={[styles.pill, { backgroundColor: COLORS[latest.kind] }]}>
        <Text style={styles.text}>{latest.text}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 12,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 200,
  },
  pill: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  text: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
  },
});
